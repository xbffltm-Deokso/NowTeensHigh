"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearAttempts,
  endAdminSession,
  endStudentSession,
  getCurrentStudent,
  hashPin,
  isAdmin,
  startAdminSession,
  startStudentSession,
  takeAttempt,
  verifyAdminPassword,
  verifyPin,
} from "@/lib/auth";
import { COUNSELING_MAX } from "@/lib/counseling";
import {
  countRecentNotes,
  db,
  endNoteThread,
  findStudent,
  replyNote,
  saveCounselingPost,
  saveCounselingReply,
  saveGender,
  saveResult,
  setNotesBlocked,
  startNoteThread,
} from "@/lib/db";
import { isGender } from "@/lib/gender";
import { NOTE_BLOCKED, NOTE_MAX, NOTE_PER_MINUTE, isThreadId } from "@/lib/notes";
import { isRole } from "@/lib/roles";
import { TESTS, areValidAnswers, isTestType } from "@/lib/tests";

/** login: 기본, register: 처음 온 사람 확인, set-pin: 초기화 후 새 비밀번호 */
export interface LoginState {
  step: "login" | "register" | "set-pin";
  error?: string;
}

const LOCKED = "비밀번호를 5번 틀려서 잠겼어요. 10분 뒤에 다시 해 주세요.";

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** 한글 이름의 띄어쓰기 차이로 계정이 나뉘지 않게 한다. */
function normalizeName(raw: string): string {
  const name = raw.normalize("NFC");
  return /[가-힣]/.test(name) ? name.replace(/\s+/g, "") : name.replace(/\s+/g, " ");
}

function isValidBirthdate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // 2월 30일처럼 없는 날짜는 다른 날로 바뀌므로 되돌려 비교한다.
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= "1900-01-01" &&
    date.getTime() <= Date.now()
  );
}

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const step = field(form, "step");
  const name = normalizeName(field(form, "name"));
  const birthdate = field(form, "birthdate");
  const pin = field(form, "pin");
  const pinConfirm = field(form, "pinConfirm");

  if (!name || name.length > 30) return { step: "login", error: "이름을 확인해 주세요." };
  if (!isValidBirthdate(birthdate)) {
    return { step: "login", error: "생년월일을 2009-03-15처럼 입력해 주세요." };
  }
  if (!/^\d{4}$/.test(pin)) {
    return {
      step: step === "register" || step === "set-pin" ? step : "login",
      error: "비밀번호는 숫자 4자리예요.",
    };
  }

  const student = await findStudent(name, birthdate);

  // 처음 온 사람
  if (!student) {
    if (step !== "register") return { step: "register" };
    const role = field(form, "role");
    if (!isRole(role)) return { step: "register", error: "학생인지 선생님인지 골라 주세요." };
    const gender = field(form, "gender");
    if (pin !== pinConfirm) return { step: "register", error: "두 비밀번호가 달라요. 다시 입력해 주세요." };
    const sql = await db();
    const rows = await sql`
      INSERT INTO students (name, birthdate, role, gender, pin_hash)
      VALUES (${name}, ${birthdate}::date, ${role}, ${isGender(gender) ? gender : null}, ${await hashPin(pin)})
      ON CONFLICT (name, birthdate) DO NOTHING RETURNING id`;
    if (rows.length === 0) return { step: "login", error: "이미 등록되어 있어요. 비밀번호로 로그인해 주세요." };
    await startStudentSession(Number(rows[0].id));
    redirect("/profile");
  }

  // 관리자가 비밀번호를 초기화한 학생
  if (student.pin_reset_required || !student.pin_hash) {
    if (step !== "set-pin") return { step: "set-pin" };
    if (pin !== pinConfirm) return { step: "set-pin", error: "두 비밀번호가 달라요. 다시 입력해 주세요." };
    const sql = await db();
    const rows = await sql`
      UPDATE students SET pin_hash = ${await hashPin(pin)}, pin_reset_required = false
      WHERE id = ${student.id} AND (pin_reset_required OR pin_hash IS NULL) RETURNING id`;
    if (rows.length === 0) return { step: "login", error: "비밀번호가 이미 바뀌었어요. 다시 로그인해 주세요." };
    await startStudentSession(student.id);
    redirect("/profile");
  }

  // 일반 로그인
  const attemptKey = `student:${student.id}`;
  const attempt = await takeAttempt(attemptKey);
  if (!attempt.allowed) return { step: "login", error: LOCKED };
  if (!(await verifyPin(pin, student.pin_hash))) {
    return {
      step: "login",
      error: attempt.remaining > 0 ? `비밀번호가 달라요. ${attempt.remaining}번 더 시도할 수 있어요.` : LOCKED,
    };
  }
  await clearAttempts(attemptKey);
  await startStudentSession(student.id);
  redirect("/profile");
}

export async function logoutAction(): Promise<void> {
  await endStudentSession();
  redirect("/");
}

export async function submitTestAction(type: string, answers: string[]): Promise<{ error: string }> {
  const student = await getCurrentStudent();
  if (!student) redirect("/");
  if (!isTestType(type) || !areValidAnswers(type, answers)) {
    return { error: "빠진 답이 있어요. 다시 확인해 주세요." };
  }
  await saveResult(student.id, TESTS[type].score(answers));
  redirect(`/result/${type}`);
}

/* ---------- 고민상담 ---------- */

/** 쓰던 글이 사라지지 않도록 redirect 대신 error를 돌려준다. */
export interface SaveState {
  error?: string;
}

function checkText(value: unknown, max = COUNSELING_MAX): { text: string } | { error: string } {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return { error: "내용을 입력해 주세요." };
  if (text.length > max) return { error: `${max}자까지 쓸 수 있어요.` };
  return { text };
}

export async function createCounselingAction(content: string, anonymous: boolean): Promise<SaveState> {
  const student = await getCurrentStudent();
  if (!student) return { error: "로그인이 풀렸어요. 글을 복사해 두고 다시 로그인해 주세요." };
  const checked = checkText(content);
  if ("error" in checked) return checked;
  if (typeof anonymous !== "boolean") return { error: "익명 여부를 다시 골라 주세요." };
  await saveCounselingPost(student.id, checked.text, anonymous);
  revalidatePath("/counseling");
  return {};
}

export async function saveGenderAction(gender: string): Promise<SaveState> {
  const student = await getCurrentStudent();
  if (!student) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  if (!isGender(gender)) return { error: "성별을 다시 골라 주세요." };
  await saveGender(student.id, gender);
  revalidatePath("/profile");
  return {};
}

/* ---------- 익명 쪽지 ---------- */

/** threadId가 null이면 무작위 친구에게 새 대화를 연다. 학생끼리만 쓴다. */
export async function sendNoteAction(
  threadId: string | null,
  content: string,
): Promise<SaveState & { threadId?: string }> {
  const student = await getCurrentStudent();
  if (!student) return { error: "로그인이 풀렸어요. 글을 복사해 두고 다시 로그인해 주세요." };
  if (student.role !== "student") return { error: "익명 쪽지는 학생끼리만 쓸 수 있어요." };
  if (student.notes_blocked) return { error: NOTE_BLOCKED };
  const checked = checkText(content, NOTE_MAX);
  if ("error" in checked) return checked;
  if (threadId !== null && !isThreadId(threadId)) return { error: "대화를 찾을 수 없어요." };
  if ((await countRecentNotes(student.id)) >= NOTE_PER_MINUTE) {
    return { error: "쪽지를 너무 빨리 보내고 있어요. 1분 뒤에 다시 보내 주세요." };
  }
  const sent =
    threadId === null
      ? await startNoteThread(student.id, checked.text)
      : (await replyNote(threadId, student.id, checked.text)) && threadId;
  if (!sent) {
    return { error: threadId === null ? "지금은 새로 보낼 친구가 없어요. 이어 가던 대화에 답장해 보세요." : "대화를 찾을 수 없어요." };
  }
  revalidatePath("/notes", "layout");
  return { threadId: sent };
}

export async function endNoteAction(form: FormData): Promise<void> {
  const student = await getCurrentStudent();
  if (!student) redirect("/");
  const id = form.get("threadId");
  if (isThreadId(id)) await endNoteThread(id, student.id);
  revalidatePath("/notes", "layout");
  redirect("/notes?ended=1");
}

/* ---------- 어드민 ---------- */

export async function replyCounselingAction(postId: number, reply: string): Promise<SaveState> {
  if (!(await isAdmin())) return { error: "로그인이 풀렸어요. 답글을 복사해 두고 다시 로그인해 주세요." };
  const checked = checkText(reply);
  if ("error" in checked) return checked;
  if (!Number.isInteger(postId) || !(await saveCounselingReply(postId, checked.text))) {
    return { error: "글을 찾을 수 없어요." };
  }
  revalidatePath("/admin");
  return {};
}

export async function adminLoginAction(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const password = form.get("password");
  const head = await headers();
  const ip = head.get("x-real-ip") ?? head.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const attemptKey = `admin:${ip}`;

  const attempt = await takeAttempt(attemptKey);
  if (!attempt.allowed) return { error: LOCKED };
  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    return { error: attempt.remaining > 0 ? `비밀번호가 달라요. (${attempt.remaining}번 남음)` : LOCKED };
  }
  await clearAttempts(attemptKey);
  await startAdminSession();
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin");
}

export async function resetPinAction(form: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin");
  const id = Number(form.get("studentId"));
  if (!Number.isInteger(id) || id <= 0) return;
  const sql = await db();
  await sql.transaction([
    sql`UPDATE students SET pin_hash = NULL, pin_reset_required = true WHERE id = ${id}`,
    sql`DELETE FROM sessions WHERE student_id = ${id}`,
    sql`DELETE FROM login_attempts WHERE key = ${`student:${id}`}`,
  ]);
  revalidatePath("/admin");
}

export async function blockNotesAction(form: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin");
  const id = Number(form.get("studentId"));
  if (!Number.isInteger(id) || id <= 0) return;
  await setNotesBlocked(id, form.get("blocked") === "true");
  revalidatePath("/admin");
}

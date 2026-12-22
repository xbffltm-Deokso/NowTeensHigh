import Link from "next/link";
import { adminLogoutAction } from "@/app/actions";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { MatePicker } from "@/components/MatePicker";
import { NoteBlockButton } from "@/components/NoteBlockButton";
import { NoteBubble } from "@/components/NoteBubble";
import { ReplyForm } from "@/components/ReplyForm";
import { ResetPinButton } from "@/components/ResetPinButton";
import { SetupError } from "@/components/SetupError";
import { TypeMap, type MapLink } from "@/components/TypeMap";
import { isAdmin } from "@/lib/auth";
import { hasDatabaseUrl, listAllNotes, listCounselingPosts, listLatestResults, listStudents, type StudentRow } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { GENDER_LABELS } from "@/lib/gender";
import { matesOf, toMatchStudents, type MatchStudent } from "@/lib/match";
import { ROLES, ROLE_LABELS, isRole, type Role } from "@/lib/roles";
import { TESTS, TEST_TYPES, groupKey, isTestType, viewResult, type TestResult, type TestType } from "@/lib/tests";
import { buildGroups, hasAll, sharedTraits, similarity, toMapPeople, type MapPerson } from "@/lib/typemap";

export const metadata = { title: "관리자 | 나 알기 너 알기" };

interface AdminStudent extends StudentRow {
  results: Partial<Record<TestType, TestResult>>;
}

const TABS = [
  ["students", "참여자 목록"],
  ["groups", "유형별 보기"],
  ["map", "유형 지도"],
  ["match", "연합 매칭"],
  ["counseling", "고민상담"],
  ["notes", "익명 쪽지"],
] as const;

type SearchParams = Record<string, string | string[] | undefined>;

/** 값이 있는 조건만 붙인 관리자 페이지 주소 */
function adminHref(params: { tab: string; role?: Role; test?: TestType; type?: string }): string {
  const entries = Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return `/admin?${new URLSearchParams(entries)}`;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  if (!process.env.ADMIN_PASSWORD) return <SetupError name="ADMIN_PASSWORD" />;
  if (!(await isAdmin())) {
    return (
      <main className="page">
        <header className="hero">
          <h1>관리자 페이지</h1>
        </header>
        <AdminLoginForm />
      </main>
    );
  }

  const query = await searchParams;
  const tab = TABS.find(([key]) => key === query.tab)?.[0] ?? "students";
  const role = isRole(query.role) ? query.role : undefined;
  const test = isTestType(query.test) ? query.test : "mbti";

  return (
    <main className={tab === "map" ? "page wide map-page" : "page wide"}>
      <header className="topbar">
        <h1>관리자 페이지</h1>
        <form action={adminLogoutAction}>
          <button className="button small ghost">로그아웃</button>
        </form>
      </header>
      <nav className="tabs">
        {TABS.map(([key, label]) => (
          <Link key={key} href={adminHref({ tab: key, role })} aria-current={tab === key ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {tab === "counseling" ? (
        <CounselingTab />
      ) : tab === "notes" ? (
        <NotesTab />
      ) : (
        <PeopleTabs tab={tab} role={role} test={test} selected={query.type} />
      )}
    </main>
  );
}

/** 참여자 정보를 쓰는 탭들. 학생/선생님 필터를 함께 쓴다. */
async function PeopleTabs({
  tab,
  role,
  test,
  selected,
}: {
  tab: "students" | "groups" | "map" | "match";
  role: Role | undefined;
  test: TestType;
  selected: string | string[] | undefined;
}) {
  const [rows, latest] = await Promise.all([listStudents(), listLatestResults()]);
  const everyone: AdminStudent[] = rows.map((row) => ({ ...row, results: {} }));
  const byId = new Map(everyone.map((s) => [s.id, s]));
  for (const r of latest) {
    const student = byId.get(r.student_id);
    if (student) student.results[r.test_type] = r.result_json;
  }
  const students = role ? everyone.filter((s) => s.role === role) : everyone;
  const people = toMapPeople(students, latest, true);
  const keep = tab === "groups" ? { tab, test } : { tab };

  return (
    <>
      <nav className="chips" aria-label="학생/선생님 필터">
        <Link className="chip" href={adminHref(keep)} aria-current={role ? undefined : "true"}>
          전체 <strong>{everyone.length}</strong>
        </Link>
        {ROLES.map((r) => (
          <Link
            key={r}
            className="chip"
            href={adminHref({ ...keep, role: r })}
            aria-current={r === role ? "true" : undefined}
          >
            {ROLE_LABELS[r]} <strong>{everyone.filter((s) => s.role === r).length}</strong>
          </Link>
        ))}
      </nav>
      {tab === "students" && <StudentsTab students={students} />}
      {tab === "groups" && <GroupsTab students={students} role={role} test={test} selected={selected} />}
      {tab === "map" && <MapTab people={people} total={students.length} />}
      {tab === "match" && <MatchTab people={people} />}
    </>
  );
}

function RoleBadge({ role }: { role: Role }) {
  return <span className={`badge role-${role}`}>{ROLE_LABELS[role]}</span>;
}

function StudentsTab({ students }: { students: AdminStudent[] }) {
  if (students.length === 0) return <p className="card center">아직 등록한 사람이 없어요.</p>;
  const finished = students.filter((s) => TEST_TYPES.every((t) => s.results[t])).length;
  return (
    <>
      <p className="muted">
        {students.length}명 · 검사 3개 모두 완료 {finished}명
      </p>
      <ul className="student-list">
        {students.map((s) => (
          <li key={s.id} className="card student">
            <div>
              <strong>{s.name}</strong>{" "}
              <span className="muted">
                {s.birthdate}
                {s.gender && ` · ${GENDER_LABELS[s.gender]}`}
              </span>{" "}
              <RoleBadge role={s.role} />
            </div>
            <div className="chips">
              {TEST_TYPES.map((t) => {
                const result = s.results[t];
                return (
                  <span key={t} className={result ? "chip" : "chip empty"}>
                    {TESTS[t].title} <strong>{result ? viewResult(result).code : "미완료"}</strong>
                  </span>
                );
              })}
            </div>
            {s.pin_reset_required ? (
              <span className="muted">초기화됨 · 새 비밀번호 기다리는 중</span>
            ) : (
              <ResetPinButton studentId={s.id} name={s.name} />
            )}
            {s.role === "student" && <NoteBlockButton studentId={s.id} name={s.name} blocked={s.notes_blocked} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function GroupsTab({
  students,
  role,
  test,
  selected,
}: {
  students: AdminStudent[];
  role: Role | undefined;
  test: TestType;
  selected: string | string[] | undefined;
}) {
  const groups = TESTS[test].groups.map((group) => ({
    ...group,
    members: students.filter((s) => {
      const result = s.results[test];
      return result && groupKey(result) === group.key;
    }),
  }));
  const active = groups.find((g) => g.key === selected);
  const shown = active ? [active] : groups.filter((g) => g.members.length > 0);
  const missing = students.filter((s) => !s.results[test]);

  return (
    <>
      <nav className="tabs sub">
        {TEST_TYPES.map((t) => (
          <Link
            key={t}
            href={adminHref({ tab: "groups", role, test: t })}
            aria-current={t === test ? "page" : undefined}
          >
            {TESTS[t].title}
          </Link>
        ))}
      </nav>
      <nav className="chips" aria-label="유형 필터">
        <Link
          className="chip"
          href={adminHref({ tab: "groups", role, test })}
          aria-current={active ? undefined : "true"}
        >
          전체
        </Link>
        {groups.map((g) => (
          <Link
            key={g.key}
            className={g.members.length > 0 ? "chip" : "chip empty"}
            href={adminHref({ tab: "groups", role, test, type: g.key })}
            aria-current={g === active ? "true" : undefined}
          >
            {g.key} <strong>{g.members.length}</strong>
          </Link>
        ))}
      </nav>
      {shown.length === 0 && <p className="card center">아직 이 검사를 끝낸 사람이 없어요.</p>}
      {shown.map((g) => (
        <section key={g.key} className="card">
          <h2>
            {g.label} <span className="muted">{g.members.length}명</span>
          </h2>
          <NameList students={g.members} />
        </section>
      ))}
      {!active && missing.length > 0 && (
        <section className="card">
          <h2>
            미완료 <span className="muted">{missing.length}명</span>
          </h2>
          <NameList students={missing} />
        </section>
      )}
    </>
  );
}

function NameList({ students }: { students: AdminStudent[] }) {
  if (students.length === 0) return <p className="muted">해당하는 사람이 없어요.</p>;
  return (
    <ul className="plain">
      {students.map((s) => (
        <li key={s.id}>
          {s.name} <span className="muted">{s.birthdate}</span> <RoleBadge role={s.role} />
        </li>
      ))}
    </ul>
  );
}

function MapTab({ people, total }: { people: MapPerson[]; total: number }) {
  const links: Record<number, MapLink[]> = Object.fromEntries(
    people.map((a) => [
      a.id,
      people
        .filter((b) => b.id !== a.id)
        .map((b) => ({ id: b.id, score: similarity(a, b), shared: sharedTraits(a, b) }))
        .filter((l) => l.shared.length > 0)
        .sort((x, y) => y.score - x.score),
    ]),
  );
  const waiting = total - people.filter(hasAll).length;
  return (
    <>
      <TypeMap people={people} groups={buildGroups(people)} links={links} />
      {waiting > 0 && (
        <p className="muted">세 검사를 아직 다 끝내지 않은 {waiting}명은 “세 검사 함께”에 나오지 않아요.</p>
      )}
    </>
  );
}

function MatchTab({ people }: { people: MapPerson[] }) {
  const ready = toMatchStudents(people);
  if (ready.length < 2) {
    return <p className="card center">MBTI 스타일 검사를 끝낸 사람이 2명 이상이면 보여 드려요.</p>;
  }
  const withCode = (s: MatchStudent) => `${s.name} ${s.code}`;
  return (
    <MatePicker
      people={ready.map((s) => {
        const { easy, growth } = matesOf(s, ready);
        return { id: s.id, name: withCode(s), mates: { easy: easy.map(withCode), growth: growth.map(withCode) } };
      })}
    />
  );
}

async function NotesTab() {
  const notes = await listAllNotes();
  if (notes.length === 0) return <p className="card center">아직 주고받은 쪽지가 없어요.</p>;
  const threads = new Map<number, typeof notes>();
  for (const note of notes) threads.set(note.thread_id, [...(threads.get(note.thread_id) ?? []), note]);
  // 마지막 쪽지가 최근인 대화부터
  const sorted = [...threads.values()].sort((a, b) => b[b.length - 1].id - a[a.length - 1].id);
  return (
    <>
      <p className="muted">
        대화 {sorted.length}개 · 쪽지 {notes.length}통 · 학생들에게는 서로 이름이 보이지 않아요.
      </p>
      {sorted.map((thread) => (
        <article key={thread[0].thread_id} className="card">
          <h2>
            {thread[0].starter} ↔ {thread[0].receiver}{" "}
            {thread[0].ended && <span className="badge">그만둔 대화</span>}
          </h2>
          <ol className="note-thread">
            {thread.map((m) => (
              <NoteBubble key={m.id} note={m} who={m.sender} right={!m.by_starter} />
            ))}
          </ol>
          <div className="note-people">
            {[
              { id: thread[0].starter_id, name: thread[0].starter, blocked: thread[0].starter_blocked },
              { id: thread[0].receiver_id, name: thread[0].receiver, blocked: thread[0].receiver_blocked },
            ].map((p) => (
              <div key={p.id}>
                <strong>{p.name}</strong>
                <NoteBlockButton studentId={p.id} name={p.name} blocked={p.blocked} />
              </div>
            ))}
          </div>
        </article>
      ))}
    </>
  );
}

async function CounselingTab() {
  const posts = await listCounselingPosts();
  if (posts.length === 0) return <p className="card center">아직 상담 글이 없어요.</p>;
  return (
    <>
      <p className="muted">
        {posts.length}개 · 답글 쓸 글 {posts.filter((p) => !p.reply).length}개 · 답글은 글쓴이 본인에게만 보여요.
      </p>
      {posts.map((post) => (
        <article key={post.id} className="card">
          <div>
            <strong>{post.name ?? "익명"}</strong> {post.role && <RoleBadge role={post.role} />}{" "}
            <span className="muted">{formatDate(post.created_at)}</span>
          </div>
          <p className="post-text">{post.content}</p>
          <ReplyForm postId={post.id} reply={post.reply} />
        </article>
      ))}
    </>
  );
}

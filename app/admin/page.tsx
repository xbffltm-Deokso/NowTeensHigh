import Link from "next/link";
import { adminLogoutAction } from "@/app/actions";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { ReplyForm } from "@/components/ReplyForm";
import { ResetPinButton } from "@/components/ResetPinButton";
import { SetupError } from "@/components/SetupError";
import { isAdmin } from "@/lib/auth";
import { hasDatabaseUrl, listCounselingPosts, listLatestResults, listStudents, type StudentRow } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { EASY_LABEL, GROWTH_LABEL, matchLabel, matesOf, suggestPairs, type MatchStudent } from "@/lib/match";
import { ROLES, ROLE_LABELS, isRole, type Role } from "@/lib/roles";
import { TESTS, TEST_TYPES, groupKey, isTestType, viewResult, type TestResult, type TestType } from "@/lib/tests";

export const metadata = { title: "관리자 | 나 알기 너 알기" };

interface AdminStudent extends StudentRow {
  results: Partial<Record<TestType, TestResult>>;
}

const TABS = [
  ["students", "참여자 목록"],
  ["groups", "유형별 보기"],
  ["match", "연합 매칭"],
  ["counseling", "고민상담"],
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
    <main className="page wide">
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
      ) : (
        <PeopleTabs tab={tab} role={role} test={test} selected={query.type} />
      )}
    </main>
  );
}

/** 참여자 정보를 쓰는 세 탭. 학생/선생님 필터를 함께 쓴다. */
async function PeopleTabs({
  tab,
  role,
  test,
  selected,
}: {
  tab: "students" | "groups" | "match";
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
      {tab === "match" && <MatchTab students={students} />}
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
              <strong>{s.name}</strong> <span className="muted">{s.birthdate}</span> <RoleBadge role={s.role} />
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
              <span className="muted">🔑 초기화됨 · 새 비밀번호 기다리는 중</span>
            ) : (
              <ResetPinButton studentId={s.id} name={s.name} />
            )}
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

function MatchTab({ students }: { students: AdminStudent[] }) {
  const names = students.map((s) => s.name);
  const ready: MatchStudent[] = students.flatMap((s) => {
    const result = s.results.mbti;
    if (result?.test !== "mbti") return [];
    // 동명이인은 생년월일을 붙여 구분한다.
    const duplicated = names.filter((n) => n === s.name).length > 1;
    const name = duplicated ? `${s.name}(${s.birthdate})` : s.name;
    return [{ id: s.id, name: s.role === "teacher" ? `${name} 선생님` : name, code: result.code }];
  });
  if (ready.length < 2) {
    return <p className="card center">MBTI 스타일 검사를 끝낸 사람이 2명 이상이면 짝을 제안해 드려요.</p>;
  }

  const { pairs, leftover } = suggestPairs(ready);
  return (
    <>
      <p className="muted">
        MBTI 검사를 끝낸 {ready.length}명 기준이에요. {EASY_LABEL}은 금방 편해지는 사이, {GROWTH_LABEL}는 서로 다른
        점을 배우며 함께 자라는 사이예요. 누구와도 연합할 수 있으니 모임을 짤 때 재미로 참고해 주세요.
      </p>
      <section className="card">
        <h2>💞 함께 연합할 짝 제안</h2>
        <ul className="plain pairs">
          {pairs.map(({ a, b, score }) => (
            <li key={`${a.id}-${b.id}`}>
              <span>
                {a.name} <strong className="code">{a.code}</strong> × {b.name} <strong className="code">{b.code}</strong>
              </span>
              <span className={`badge ${score >= 3 ? "easy" : "growth"}`}>{matchLabel(score)}</span>
            </li>
          ))}
        </ul>
        {leftover && (
          <p className="muted">
            인원이 홀수예요. {leftover.name}({leftover.code})님은 한 짝에 함께 넣어 3명으로 만들어 주세요.
          </p>
        )}
      </section>
      <section className="card">
        <h2>🔎 한 사람씩 보기</h2>
        <ul className="plain">
          {ready.map((s) => {
            const { easy, growth } = matesOf(s, ready);
            return (
              <li key={s.id}>
                <strong>{s.name}</strong> <span className="muted">{s.code}</span>
                <MateRow label={EASY_LABEL} kind="easy" mates={easy} />
                <MateRow label={GROWTH_LABEL} kind="growth" mates={growth} />
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function MateRow({ label, kind, mates }: { label: string; kind: "easy" | "growth"; mates: MatchStudent[] }) {
  if (mates.length === 0) return null;
  return (
    <div className="chips mates">
      <span className="muted">{label}</span>
      {mates.map((m) => (
        <span key={m.id} className={`badge ${kind}`}>
          {m.name} {m.code}
        </span>
      ))}
    </div>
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

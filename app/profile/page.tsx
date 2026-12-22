import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions";
import { GenderPicker } from "@/components/GenderPicker";
import { Mascot } from "@/components/Mascot";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { COUNSELOR } from "@/lib/counseling";
import { hasDatabaseUrl, listOwnNoteThreads, listResults } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { TESTS, TEST_TYPES, viewResult } from "@/lib/tests";

export default async function ProfilePage() {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");

  const isStudent = student.role === "student";
  const [results, threads] = await Promise.all([
    listResults(student.id),
    isStudent ? listOwnNoteThreads(student.id) : [],
  ]);
  const unread = threads.reduce((sum, t) => sum + t.unread, 0);
  const done = TEST_TYPES.filter((type) => results.some((r) => r.test_type === type)).length;

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="muted">{student.birthdate}</p>
          <h1>
            {student.name}
            {student.role === "teacher" ? " 선생님, 반가워요!" : ", 안녕!"}
          </h1>
        </div>
        <form action={logoutAction}>
          <button className="button small ghost">로그아웃</button>
        </form>
      </header>

      <section className="progress">
        <p>
          <strong>
            검사 {TEST_TYPES.length}개 중 {done}개 완료
          </strong>
        </p>
        <div className="slots" aria-hidden="true">
          {TEST_TYPES.map((type, i) => (
            <i key={type} className={i < done ? "on" : undefined} />
          ))}
        </div>
        <p>
          {done === TEST_TYPES.length ? "모두 끝냈어요! 결과를 나누며 서로를 더 알아가 보세요." : "정답은 없어요. 편하게 골라 보세요."}
        </p>
      </section>

      {TEST_TYPES.map((type) => {
        const info = TESTS[type];
        const history = results.filter((r) => r.test_type === type);
        const latest = history[0];
        const view = latest && viewResult(latest.result_json);
        return (
          <section key={type} className={`card test-card ${type}`}>
            <div className="test-head">
              <div>
                <h2>{info.title}</h2>
                {view ? (
                  <>
                    <p className="test-code">{view.code}</p>
                    <p>{view.name}</p>
                  </>
                ) : (
                  <p>{info.description}</p>
                )}
              </div>
              <div className="test-face">
                <Mascot type={type} code={view?.code ?? ""} hidden={!view} />
              </div>
            </div>
            {view ? (
              <div className="row">
                <Link className="button" href={`/result/${type}`}>
                  결과 보기
                </Link>
                <Link className="button ghost" href={`/test/${type}`}>
                  다시 하기
                </Link>
              </div>
            ) : (
              <Link className="button" href={`/test/${type}`}>
                시작하기 · {info.items.length}문항
              </Link>
            )}
            {history.length > 1 && (
              <details>
                <summary>지난 기록 {history.length - 1}개</summary>
                <ul className="plain">
                  {history.slice(1).map((r, i) => (
                    <li key={i}>
                      {formatDate(r.created_at)} · <strong>{viewResult(r.result_json).code}</strong>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}

      <section className="card">
        <h2>비슷한 유형 · 다른 유형</h2>
        <p className="muted">나와 비슷한 사람을 찾고, 나와 다른 친구를 대하는 팁도 읽어 보세요.</p>
        <Link className="button" href="/similar">
          찾아보기
        </Link>
      </section>

      <section className="card">
        <h2>연합 매칭</h2>
        <p className="muted">나와 친해지기 쉬운 짝과 성장 메이트를 모두 보여 드려요.</p>
        <Link className="button" href="/match">
          나의 짝 보기
        </Link>
      </section>

      {isStudent && (
        <section className="card">
          <h2>
            익명 쪽지 {unread > 0 && <span className="badge easy">새 쪽지 {unread}</span>}
          </h2>
          <p className="muted">친구 한 명에게 무작위로 전해져요. 이름 없이 이야기를 나눠 보세요.</p>
          <Link className="button" href="/notes">
            쪽지 쓰기 · 답장 보기
          </Link>
        </section>
      )}

      <section className="card letter">
        <h2>고민상담</h2>
        <p className="muted">{COUNSELOR}께 마음을 나눠 보세요. 익명으로도 쓸 수 있어요.</p>
        <Link className="button ghost" href="/counseling">
          고민 나누기 · 답글 보기
        </Link>
      </section>

      <section className="card">
        <h2>내 정보</h2>
        <GenderPicker gender={student.gender} />
      </section>
    </main>
  );
}

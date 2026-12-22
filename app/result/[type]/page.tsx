import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl, listResults } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { EASY_LABEL, GROWTH_LABEL } from "@/lib/match";
import { TESTS, isTestType, viewResult } from "@/lib/tests";

export default async function ResultPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isTestType(type)) notFound();
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");

  const latest = (await listResults(student.id)).find((r) => r.test_type === type);
  if (!latest) redirect(`/test/${type}`);
  const view = viewResult(latest.result_json);

  return (
    <main className={`page ${type}`}>
      <section className="photocard">
        <div className="photo">
          <p className="photo-label">
            <span>{student.name}</span>
            <span>{TESTS[type].title}</span>
          </p>
          <Mascot type={type} code={view.code} />
        </div>
        <p className="result-code">{view.code}</p>
        <h1>{view.name}</h1>
        <p className="tagline">{view.tagline}</p>
      </section>

      {view.notes.length > 0 && (
        <section className="card result-notes">
          {view.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </section>
      )}

      <section className="card">
        <h2>나의 점수</h2>
        <div className="bars">
          {view.bars.map((bar) => (
            <div key={bar.left}>
              <div className="bar-label">
                <span>{bar.left}</span>
                <span className="muted">{bar.value}</span>
                {bar.right && <span>{bar.right}</span>}
              </div>
              <div className={bar.right ? "track dual" : "track"} aria-hidden="true">
                <div className="fill" style={{ width: `${bar.percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>내가 공동체에 더하는 강점</h2>
        <ul>
          {view.strengths.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>함께하는 모임에서 나는</h2>
        <p>{view.inClass}</p>
      </section>

      <section className="card">
        <h2>{EASY_LABEL}</h2>
        <div className="chips">
          {view.goodWith.map((match) => (
            <span key={match.code} className="chip">
              <strong>{match.code}</strong> {match.name}
            </span>
          ))}
        </div>
        <p>{view.goodWithReason}</p>
      </section>

      <section className="card">
        <h2>{GROWTH_LABEL}</h2>
        <p>
          나와 많이 다른 유형은 서로를 자라게 하는 {GROWTH_LABEL}예요. 내가 못 보던 것을 보여 주는 사람이니, 어떤 점이
          다른지 먼저 물어보고 들어 보세요.
        </p>
      </section>

      <section className="card">
        <h2>더 깊이 연합하려면</h2>
        <p>{view.growth}</p>
      </section>

      <p className="muted center">
        {formatDate(latest.created_at)} 검사 · 재미로 보는 검사예요. 유형은 서로를 나누는 선이 아니라 이해하는
        실마리예요. 어떤 유형이든 그대로 소중해요.
      </p>

      <div className="row">
        <Link className="button" href="/profile">
          내 프로필
        </Link>
        <Link className="button ghost" href={`/test/${type}`}>
          다시 하기
        </Link>
      </div>
    </main>
  );
}

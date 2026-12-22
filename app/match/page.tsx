import Link from "next/link";
import { redirect } from "next/navigation";
import { MateLists } from "@/components/MateLists";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl, listLatestResults, listStudents } from "@/lib/db";
import { matesOf, toMatchStudents } from "@/lib/match";
import { toMapPeople } from "@/lib/typemap";

export const metadata = { title: "연합 매칭 | 나 알기 너 알기" };

export default async function MatchPage() {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");

  const ready = toMatchStudents(toMapPeople(...(await Promise.all([listStudents(), listLatestResults()]))));
  const me = ready.find((s) => s.id === student.id);
  // 이름만 보낸다. 다른 사람의 검사 결과는 화면에 싣지 않는다.
  const mates = me && matesOf(me, ready);

  return (
    <main className="page">
      <header className="topbar">
        <h1>연합 매칭</h1>
        <Link className="button small ghost" href="/profile">
          내 프로필
        </Link>
      </header>
      {mates ? (
        <>
          <p>내 MBTI 스타일 결과를 기준으로 골랐어요.</p>
          <MateLists easy={mates.easy.map((m) => m.name)} growth={mates.growth.map((m) => m.name)} />
          <p className="muted center">재미로 보는 매칭이에요. 누구와도 연합할 수 있어요.</p>
        </>
      ) : (
        <section className="card">
          <h2>MBTI 스타일 검사를 먼저 해 주세요</h2>
          <p>검사를 끝내면 나와 친해지기 쉬운 짝과 성장 메이트를 볼 수 있어요.</p>
          <Link className="button" href="/test/mbti">
            검사하러 가기
          </Link>
        </section>
      )}
    </main>
  );
}

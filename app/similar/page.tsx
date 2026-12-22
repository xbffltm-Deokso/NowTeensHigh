import Link from "next/link";
import { redirect } from "next/navigation";
import { SetupError } from "@/components/SetupError";
import { DifferentTypes } from "@/components/DifferentTypes";
import { SimilarFinder } from "@/components/SimilarFinder";
import { TypeTabs } from "@/components/TypeTabs";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl, listLatestResults, listStudents } from "@/lib/db";
import { otherTypesOf } from "@/lib/tips";
import { sharedTraits, similarity, toMapPeople, traitsOf } from "@/lib/typemap";

export const metadata = { title: "유형으로 찾기 | 나 알기 너 알기" };

export default async function SimilarPage() {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");

  const people = toMapPeople(...(await Promise.all([listStudents(), listLatestResults()])));
  const me = people.find((p) => p.id === student.id);
  // 다른 사람의 검사 코드는 싣지 않고, 유형별 이름과 나와 같은 점만 보낸다.
  const others = me
    ? people
        .filter((p) => p.id !== me.id)
        .sort((a, b) => similarity(me, b) - similarity(me, a))
        .map((p) => ({ name: p.name, shared: sharedTraits(me, p) }))
        .filter((p) => p.shared.length > 0)
    : [];

  return (
    <main className="page">
      <header className="topbar">
        <h1>유형으로 찾기</h1>
        <Link className="button small ghost" href="/profile">
          내 프로필
        </Link>
      </header>
      {me ? (
        <TypeTabs
          similar={<SimilarFinder traits={traitsOf(me)} people={others} />}
          different={<DifferentTypes types={otherTypesOf(me, people)} />}
        />
      ) : (
        <section className="card">
          <h2>검사를 먼저 해 주세요</h2>
          <p>검사를 하나라도 끝내면 나와 비슷한 사람과 다른 사람을 찾아볼 수 있어요.</p>
          <Link className="button" href="/profile">
            검사하러 가기
          </Link>
        </section>
      )}
    </main>
  );
}

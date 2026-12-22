"use client";

import { Mascot } from "@/components/Mascot";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page">
      <section className="card center">
        <Mascot type="disc" code="C" />
        <h1>잠깐 문제가 생겼어요</h1>
        <p>잠시 뒤 다시 시도해 주세요. 계속 안 되면 선생님께 알려 주세요.</p>
        <p className="muted">관리자: DATABASE_URL이 올바른지, Neon 데이터베이스가 켜져 있는지 서버 로그에서 확인해 주세요.</p>
        <button className="button" onClick={reset}>
          다시 시도
        </button>
      </section>
    </main>
  );
}

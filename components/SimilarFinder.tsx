"use client";

import { useState } from "react";

const TOP = 8;

/** 내 성향 중 고른 조건이 모두 같은 사람을 찾는다. people은 나와 닮은 순서다. */
export function SimilarFinder({ traits, people }: { traits: string[]; people: { name: string; shared: string[] }[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const found = picked.length
    ? people.filter((p) => picked.every((t) => p.shared.includes(t)))
    : people.slice(0, TOP);

  return (
    <>
      <section className="card">
        <h2>어떤 점이 같은 사람을 찾을까요?</h2>
        <p>내 검사 결과예요. 여러 개를 고르면 모두 같은 사람만 나와요.</p>
        <div className="chips" role="group" aria-label="같은 점 고르기">
          {traits.map((t) => (
            <button
              key={t}
              type="button"
              className="chip pick"
              aria-pressed={picked.includes(t)}
              onClick={() => setPicked(picked.includes(t) ? picked.filter((x) => x !== t) : [...picked, t])}
            >
              {t}
            </button>
          ))}
        </div>
        {picked.length > 0 && (
          <button type="button" className="button small ghost" onClick={() => setPicked([])}>
            조건 지우기
          </button>
        )}
      </section>
      <section className="card" aria-live="polite">
        <h2>
          {picked.length ? picked.join(" · ") : "나와 가장 비슷한 사람"} <span className="muted">{found.length}명</span>
        </h2>
        {found.length > 0 ? (
          <ul className="plain">
            {found.map((p, i) => (
              <li key={i}>
                <strong>{p.name}</strong>
                <p className="muted">같은 점: {p.shared.join(", ")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>{picked.length ? "조건이 모두 같은 사람은 아직 없어요. 하나를 빼 보세요." : "아직 비슷한 사람이 없어요. 조금 뒤에 다시 와 주세요."}</p>
        )}
      </section>
    </>
  );
}

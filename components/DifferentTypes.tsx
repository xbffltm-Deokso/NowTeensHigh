"use client";

import { useState } from "react";
import { TEST_TYPES, type TestType } from "@/lib/tests/types";
import type { OtherType } from "@/lib/tips";

const TEST_NAMES: Record<TestType, string> = { mbti: "MBTI 스타일", disc: "DISC", enneagram: "애니어그램" };

/** 나와 다른 유형을 하나 골라 대하는 팁과 그 유형인 사람을 본다. */
export function DifferentTypes({ types }: { types: OtherType[] }) {
  const [label, setLabel] = useState(types[0].label);
  const type = types.find((t) => t.label === label) ?? types[0];

  return (
    <>
      <section className="card">
        <h2>어떤 친구가 궁금한가요?</h2>
        <p>내 결과와 다른 유형이에요. 하나를 골라 보세요.</p>
        {TEST_TYPES.map((test) => {
          const list = types.filter((t) => t.test === test);
          if (list.length === 0) return null;
          return (
            <div key={test} role="group" aria-label={TEST_NAMES[test]}>
              <p className="muted">{TEST_NAMES[test]}</p>
              <div className="chips">
                {list.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    className="chip pick"
                    aria-label={t.label}
                    aria-pressed={t.label === type.label}
                    onClick={() => setLabel(t.label)}
                  >
                    {/* 애니어그램은 이름이 길어 번호만 쓴다. 이름은 아래 제목에 나온다. */}
                    {test === "enneagram" ? t.label.split(" ")[0] : t.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>
      <section className="card tips" aria-live="polite">
        <h2>{type.label} 친구를 대할 때</h2>
        <h3>이렇게 해 주세요</h3>
        <ul>
          {type.please.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <h3>이건 조심해 주세요</h3>
        <p>{type.careful}</p>
        <h3>이렇게 말해 보세요</h3>
        <p className="say">“{type.say}”</p>
      </section>
      <section className="card">
        <h2>
          {type.label} 친구들 <span className="muted">{type.names.length}명</span>
        </h2>
        {type.names.length > 0 ? (
          <ul className="chips plain mates">
            {type.names.map((name, i) => (
              <li key={i} className="badge">
                {name}
              </li>
            ))}
          </ul>
        ) : (
          <p>아직 이 유형인 사람이 없어요.</p>
        )}
      </section>
      <p className="muted center">같은 유형이어도 사람마다 달라요. 팁은 참고만 하고, 친구에게 직접 물어보는 게 가장 좋아요.</p>
    </>
  );
}

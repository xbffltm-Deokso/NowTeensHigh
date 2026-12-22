import { EASY_LABEL, GROWTH_LABEL } from "@/lib/match";

export interface Mates {
  easy: string[];
  growth: string[];
}

/** 한 사람을 기준으로 나머지 모두를 두 목록으로 보여 준다. */
export function MateLists({ easy, growth }: Mates) {
  return (
    <>
      <MateList label={EASY_LABEL} hint="금방 편해지는 사이예요." kind="easy" names={easy} />
      <MateList label={GROWTH_LABEL} hint="서로 다른 점을 배우며 함께 자라는 사이예요." kind="growth" names={growth} />
    </>
  );
}

function MateList({ label, hint, kind, names }: { label: string; hint: string; kind: string; names: string[] }) {
  return (
    <section className="card">
      <h2>
        {label} <span className="muted">{names.length}명</span>
      </h2>
      <p>{names.length > 0 ? hint : "아직 여기에 들어갈 사람이 없어요."}</p>
      {names.length > 0 && (
        <ul className="chips plain mates">
          {names.map((name, i) => (
            <li key={i} className={`badge ${kind}`}>
              {name}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

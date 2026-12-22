import type { ReactNode } from "react";
import type { TestType } from "@/lib/tests/types";

const INK = "#17171c";
const YELLOW = "#ffd83d";
const SKY = "#a5d5ff";
const PINK = "#ffa6d3";
const LIME = "#d4f53c";
const WHITE = "#ffffff";

type Eyes = "dot" | "star" | "happy" | "sharp";
type Mouth = "open" | "smile" | "small" | "smirk";
type Top = "hair" | "cap" | "sprout" | "none";

interface Look {
  color: string;
  /** 꽃잎 수와 깊이. 0이면 둥근 네모 */
  petals: number;
  depth: number;
  eyes: Eyes;
  mouth: Mouth;
  top: Top;
  armsUp: boolean;
  blush: boolean;
}

/**
 * 유형 코드로 캐릭터 모습을 정한다. 같은 코드는 항상 같은 모습이다.
 * MBTI는 글자마다 한 부분을 맡는다: E/I 입과 팔, S/N 눈, T/F 몸, J/P 머리.
 */
function lookOf(type: TestType, code: string): Look {
  if (type === "mbti") {
    const has = (c: string) => code.includes(c);
    return {
      color: has("N") ? (has("F") ? PINK : SKY) : has("J") ? LIME : YELLOW,
      petals: has("F") ? 7 : 0,
      depth: 7,
      eyes: has("N") ? "star" : "dot",
      mouth: has("E") ? "open" : "small",
      top: has("J") ? "cap" : "hair",
      armsUp: has("E"),
      blush: has("F"),
    };
  }
  if (type === "disc") {
    const base = { depth: 8, blush: false };
    // 머리 장식은 부유형을 따른다.
    const top = ({ D: "hair", I: "sprout", S: "none", C: "cap" } as Record<string, Top>)[code[1]] ?? "none";
    if (code[0] === "D") return { ...base, top, color: YELLOW, petals: 12, eyes: "sharp", mouth: "smirk", armsUp: true };
    if (code[0] === "I") return { ...base, top, color: PINK, petals: 6, eyes: "happy", mouth: "open", armsUp: true, blush: true };
    if (code[0] === "S") return { ...base, top, color: LIME, petals: 3, depth: 3, eyes: "dot", mouth: "smile", armsUp: false, blush: true };
    return { ...base, top, color: SKY, petals: 0, eyes: "dot", mouth: "small", armsUp: false };
  }
  const n = Number(code[0]) || 1;
  return {
    color: [YELLOW, SKY, LIME, WHITE][n % 4],
    petals: n === 1 ? 0 : n + 2,
    depth: n < 5 ? 9 : 6,
    eyes: (["dot", "happy", "star", "sharp"] as const)[n % 4],
    mouth: (["smile", "small", "open", "smirk"] as const)[(n * 3) % 4],
    top: (["hair", "none", "sprout"] as const)[n % 3],
    armsUp: n % 2 === 1,
    blush: n % 3 !== 1,
  };
}

function bodyPath(petals: number, depth: number): string {
  const points: string[] = [];
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const r = petals === 0 ? 60 / (c ** 4 + s ** 4) ** 0.25 : 65 + depth * Math.cos(petals * (t + Math.PI / 2));
    points.push(`${(100 + r * c).toFixed(1)} ${(104 + r * s).toFixed(1)}`);
  }
  return `M${points.join("L")}Z`;
}

const STAR = "M0-13C2-4 4-2 13 0C4 2 2 4 0 13C-2 4-4 2-13 0C-4-2-2-4 0-13Z";

const EYES: Record<Eyes, (x: number, side: number) => ReactNode> = {
  dot: (x) => (
    <g key={x}>
      <ellipse cx={x} cy="94" rx="7.5" ry="9.5" fill={INK} />
      <circle cx={x + 2.5} cy="90" r="2.8" fill="#fff" />
    </g>
  ),
  star: (x) => <path key={x} d={STAR} transform={`translate(${x} 94)`} fill={INK} />,
  happy: (x) => <path key={x} d={`M${x - 9} 97q9-13 18 0`} fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />,
  sharp: (x, side) => (
    <g key={x}>
      <circle cx={x} cy="96" r="7" fill={INK} />
      <path d={`M${x - 10} ${83 + side * 4}L${x + 10} ${83 - side * 4}`} stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
    </g>
  ),
};

const line = { fill: "none", stroke: INK, strokeWidth: 5.5, strokeLinecap: "round" as const };

const MOUTHS: Record<Mouth, ReactNode> = {
  open: (
    <>
      <path d="M83 113H117Q116 136 100 136Q84 136 83 113Z" fill={INK} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M90 130Q100 119 110 130Q106 135 100 135Q94 135 90 130Z" fill="#ff5b45" />
    </>
  ),
  smile: <path d="M84 115Q100 130 116 115" {...line} />,
  small: <path d="M93 117Q100 123 107 117" {...line} />,
  smirk: <path d="M86 121Q104 126 115 113" {...line} />,
};

const TOPS: Record<Top, ReactNode> = {
  none: null,
  hair: <path d="M100 46Q96 28 82 24M102 46Q104 26 100 14M106 47Q112 30 126 28" {...line} strokeWidth={6.5} />,
  sprout: (
    <>
      <path d="M100 46V26" {...line} />
      <path d="M100 28Q78 30 76 10Q98 8 100 28ZM100 28Q104 8 126 12Q122 32 100 28Z" fill={INK} />
    </>
  ),
  cap: (
    <>
      <path d="M62 58Q62 24 100 24Q138 24 138 58Z" fill={INK} />
      <path d="M118 49Q156 48 164 60Q142 62 118 59Z" fill={INK} />
      <circle cx="100" cy="23" r="5" fill="#fff" />
    </>
  ),
};

/** 장식용 그림. hidden이면 아직 모으지 않은 카드의 실루엣을 그린다. */
export function Mascot({ type, code, hidden = false }: { type: TestType; code: string; hidden?: boolean }) {
  const look = lookOf(type, code);
  const arms = look.armsUp ? "M46 104Q24 92 20 66M154 104Q176 92 180 66" : "M46 112Q28 122 28 142M154 112Q172 122 172 142";
  return (
    <svg className={hidden ? "mascot hidden-mascot" : "mascot"} viewBox="0 0 200 200" aria-hidden="true">
      <path d={`${arms}M82 160V190H70M118 160V190H130`} {...line} strokeWidth={8} strokeLinejoin="round" />
      <path d={bodyPath(look.petals, look.depth)} fill={hidden ? INK : look.color} />
      {hidden ? (
        <path d="M84 92Q84 76 100 76Q116 76 116 91Q116 101 100 107V115M100 131V132" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
      ) : (
        <>
          {TOPS[look.top]}
          {look.blush && (
            <g fill="#ff5b45" opacity="0.55">
              <ellipse cx="64" cy="111" rx="8" ry="5" />
              <ellipse cx="136" cy="111" rx="8" ry="5" />
            </g>
          )}
          {EYES[look.eyes](78, -1)}
          {EYES[look.eyes](122, 1)}
          {MOUTHS[look.mouth]}
        </>
      )}
    </svg>
  );
}

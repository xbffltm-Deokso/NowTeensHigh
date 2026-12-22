import { MBTI_BEST } from "./tests/mbti";

export interface MatchStudent {
  id: number;
  name: string;
  code: string;
}

export const EASY_LABEL = "친해지기 쉬운 짝";
export const GROWTH_LABEL = "성장 메이트";

/** 점수는 짝을 정할 때만 쓰고, 화면에는 두 이름으로만 보여 준다. */
export const matchLabel = (value: number) => (value >= 3 ? EASY_LABEL : GROWTH_LABEL);

/** 흔히 쓰이는 MBTI 궁합표를 4단계로 단순화한 점수. 대칭이다. */
export function mbtiScore(a: string, b: string): number {
  if (MBTI_BEST[a].includes(b)) return 4;
  const [aIntuitive, bIntuitive] = [a[1] === "N", b[1] === "N"];
  if (aIntuitive && bIntuitive) return 3;
  if (!aIntuitive && !bIntuitive) {
    const judging = Number(a[3] === "J") + Number(b[3] === "J");
    return judging === 2 ? 3 : judging === 1 ? 2 : 1;
  }
  // N과 S의 만남: 논리형(NT)과 즉흥형(SP)은 무난, 나머지는 서로 배우는 사이
  const [n, s] = aIntuitive ? [a, b] : [b, a];
  return n[2] === "T" && s[3] === "P" ? 2 : 1;
}

const score = (a: MatchStudent, b: MatchStudent) => mbtiScore(a.code, b.code);

/**
 * 모두가 한 번씩 들어가는 짝 제안. 점수 높은 순으로 짝짓고,
 * 두 짝을 바꿔 합계가 오르면 바꾸기를 반복한다. 홀수면 한 명이 남는다.
 */
export function suggestPairs(students: MatchStudent[]): {
  pairs: { a: MatchStudent; b: MatchStudent; score: number }[];
  leftover: MatchStudent | null;
} {
  const candidates: [MatchStudent, MatchStudent][] = [];
  students.forEach((a, i) => students.slice(i + 1).forEach((b) => candidates.push([a, b])));
  candidates.sort((x, y) => score(...y) - score(...x));

  const used = new Set<number>();
  const pairs: [MatchStudent, MatchStudent][] = [];
  for (const [a, b] of candidates) {
    if (used.has(a.id) || used.has(b.id)) continue;
    used.add(a.id).add(b.id);
    pairs.push([a, b]);
  }
  let leftover = students.find((s) => !used.has(s.id)) ?? null;

  // 바꿀 때마다 합계가 반드시 오르므로 언젠가 끝난다.
  for (let improved = true; improved; ) {
    improved = false;
    for (let i = 0; i < pairs.length; i++) {
      if (leftover) {
        const [a, b] = pairs[i];
        const now = score(a, b);
        if (score(leftover, b) > now) {
          pairs[i] = [leftover, b];
          leftover = a;
          improved = true;
        } else if (score(a, leftover) > now) {
          pairs[i] = [a, leftover];
          leftover = b;
          improved = true;
        }
      }
      for (let j = i + 1; j < pairs.length; j++) {
        const [a, b] = pairs[i];
        const [c, d] = pairs[j];
        const now = score(a, b) + score(c, d);
        if (score(a, c) + score(b, d) > now) {
          pairs[i] = [a, c];
          pairs[j] = [b, d];
          improved = true;
        } else if (score(a, d) + score(b, c) > now) {
          pairs[i] = [a, d];
          pairs[j] = [b, c];
          improved = true;
        }
      }
    }
  }

  return {
    pairs: pairs.map(([a, b]) => ({ a, b, score: score(a, b) })).sort((x, y) => y.score - x.score),
    leftover,
  };
}

/** 한 사람의 친해지기 쉬운 짝(3점 이상, 높은 순)과 성장 메이트(2점 이하, 낮은 순). */
export function matesOf(student: MatchStudent, all: MatchStudent[], limit = 5) {
  const others = all
    .filter((other) => other.id !== student.id)
    .map((other) => ({ ...other, score: score(student, other) }));
  return {
    easy: others.filter((o) => o.score >= 3).sort((x, y) => y.score - x.score).slice(0, limit),
    growth: others.filter((o) => o.score < 3).sort((x, y) => x.score - y.score).slice(0, limit),
  };
}

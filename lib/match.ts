import { MBTI_BEST } from "./tests/mbti";
import type { MapPerson } from "./typemap";

export interface MatchStudent {
  id: number;
  name: string;
  code: string;
}

export const EASY_LABEL = "친해지기 쉬운 짝";
export const GROWTH_LABEL = "성장 메이트";

/** MBTI 스타일 검사를 끝낸 사람만 고른다. */
export function toMatchStudents(people: MapPerson[]): MatchStudent[] {
  return people.flatMap(({ id, name, codes }) => (codes.mbti ? [{ id, name, code: codes.mbti }] : []));
}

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

/** 한 사람의 친해지기 쉬운 짝(3점 이상, 높은 순)과 성장 메이트(2점 이하, 낮은 순). */
export function matesOf(student: MatchStudent, all: MatchStudent[]) {
  const others = all
    .filter((other) => other.id !== student.id)
    .map((other) => ({ ...other, score: score(student, other) }));
  return {
    easy: others.filter((o) => o.score >= 3).sort((x, y) => y.score - x.score),
    growth: others.filter((o) => o.score < 3).sort((x, y) => x.score - y.score),
  };
}

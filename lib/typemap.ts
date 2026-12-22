import { DISC_PROFILES } from "./tests/disc";
import { ENNEAGRAM_PROFILES } from "./tests/enneagram";
import type { Role } from "./roles";
import { TESTS, viewResult } from "./tests/index";
import { TEST_TYPES, type DiscCode, type TestResult, type TestType } from "./tests/types";

/** 지도에 놓이는 한 사람. codes는 ENFP, DS, 5w4처럼 화면에 보이는 코드다. */
export interface MapPerson {
  id: number;
  name: string;
  codes: Partial<Record<TestType, string>>;
}

export interface MapGroup {
  key: string;
  label: string;
  members: number[];
  /** 이 묶음에 많은 성향. 많은 순 */
  traits: { name: string; count: number }[];
}

export type MapMode = "all" | TestType;

type FullCodes = Record<TestType, string>;
type FullPerson = MapPerson & { codes: FullCodes };

export const LETTERS: Record<string, string> = {
  E: "외향",
  I: "내향",
  S: "현실",
  N: "상상",
  T: "논리",
  F: "공감",
  J: "계획",
  P: "즉흥",
};

export const hasAll = (p: MapPerson): p is FullPerson => TEST_TYPES.every((t) => p.codes[t]);

/** 검사마다 0~1점. 주유형이 같으면 크게, 부유형·날개로 이어지면 조금 더한다. */
const SCORES: Record<TestType, (a: string, b: string) => number> = {
  mbti: (a, b) => [...a].filter((letter, i) => letter === b[i]).length / 4,
  disc: (a, b) => {
    if (a[0] === b[0]) return a[1] === b[1] ? 1 : 0.75;
    return a[0] === b[1] && a[1] === b[0] ? 0.5 : 0;
  },
  enneagram: (a, b) => {
    if (a[0] === b[0]) return a[2] === b[2] ? 1 : 0.8;
    return a[2] === b[0] || b[2] === a[0] ? 0.4 : 0;
  },
};

/** 두 사람이 모두 끝낸 검사만 평균한다. 세 검사의 비중은 같다. */
export function similarity(a: MapPerson, b: MapPerson): number {
  const scores = TEST_TYPES.flatMap((t) => {
    const [x, y] = [a.codes[t], b.codes[t]];
    return x && y ? [SCORES[t](x, y)] : [];
  });
  return scores.length ? scores.reduce((sum, s) => sum + s, 0) / scores.length : 0;
}

/** 두 사람이 닮은 점. 화면에 이유로 보여 준다. */
export function sharedTraits(a: MapPerson, b: MapPerson): string[] {
  const mine = traitsOf(a);
  return traitsOf(b).filter((t) => mine.includes(t));
}

/** 화면에 보이는 성향 이름. MBTI 네 글자, DISC·애니어그램 주유형 */
export function traitsOf({ codes }: MapPerson): string[] {
  const traits = codes.mbti ? [...codes.mbti].map((letter) => LETTERS[letter]) : [];
  if (codes.disc) traits.push(DISC_PROFILES[codes.disc[0] as DiscCode].trait);
  if (codes.enneagram) traits.push(`${codes.enneagram[0]}번 ${ENNEAGRAM_PROFILES[Number(codes.enneagram[0])].name}`);
  return traits;
}

function countTraits(members: MapPerson[]) {
  const counts = new Map<string, number>();
  for (const trait of members.flatMap(traitsOf)) counts.set(trait, (counts.get(trait) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

const MAX_GROUP = 8;
const MIN_GROUP = 3;

/**
 * 가장 비슷한 두 묶음을 합치기를 반복한다(평균 연결). 한 묶음이 5명쯤 되면 멈춘다.
 * 같은 사람들이면 언제나 같은 결과가 나온다.
 */
function cluster(people: FullPerson[]): FullPerson[][] {
  const groups = people.map((p) => [p]);
  const target = Math.max(1, Math.ceil(people.length / 5));
  // sums[i][j]: 두 묶음 사이 모든 짝의 점수 합
  const sums = people.map((a) => people.map((b) => similarity(a, b)));
  while (groups.length > target) {
    let best: { i: number; j: number; score: number } | undefined;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        if (groups[i].length + groups[j].length > MAX_GROUP) continue;
        const score = sums[i][j] / (groups[i].length * groups[j].length);
        if (!best || score > best.score) best = { i, j, score };
      }
    }
    if (!best) break;
    const { i, j } = best;
    groups[i].push(...groups[j]);
    groups.splice(j, 1);
    sums[i].forEach((_, k) => {
      sums[i][k] += sums[j][k];
      sums[k][i] = sums[i][k];
    });
    sums.splice(j, 1);
    sums.forEach((row) => row.splice(j, 1));
  }
  // 혼자나 둘만 남는 사람이 없게, 작은 묶음은 풀어서 가장 비슷한 묶음에 넣는다.
  const kept = groups.filter((g) => g.length >= MIN_GROUP);
  if (kept.length === 0) return [people];
  const closeness = (p: FullPerson, g: FullPerson[]) => g.reduce((sum, m) => sum + similarity(p, m), 0) / g.length;
  for (const p of groups.filter((g) => g.length < MIN_GROUP).flat()) {
    kept.reduce((best, g) => (closeness(p, g) > closeness(p, best) ? g : best)).push(p);
  }
  return kept.sort((a, b) => b.length - a.length);
}

/** 묶음 이름은 절반 넘게 가진 성향 가운데 전체보다 두드러진 것 두세 개로 짓는다. */
function nameGroup(members: FullPerson[], everyone: FullPerson[], used: Set<string>): string {
  const overall = new Map(countTraits(everyone).map((t) => [t.name, t.count / everyone.length]));
  const top = countTraits(members)
    .map((t) => ({ name: t.name, share: t.count / members.length }))
    .filter((t) => t.share > 0.5)
    .sort((a, b) => 2 * b.share - overall.get(b.name)! - (2 * a.share - overall.get(a.name)!))
    .map((t) => t.name.replace(/^\d번 /, ""));
  for (let n = 2; n <= top.length; n++) {
    const label = top.slice(0, n).join(" · ");
    if (!used.has(label)) {
      used.add(label);
      return label;
    }
  }
  return top.join(" · ") || "여러 색깔";
}

export function buildGroups(people: MapPerson[]): Record<MapMode, MapGroup[]> {
  const full = people.filter(hasAll);
  const used = new Set<string>();
  const all = (full.length ? cluster(full) : []).map((members, i) => ({
    key: `all-${i}`,
    label: nameGroup(members, full, used),
    members: members.map((m) => m.id),
    traits: countTraits(members),
  }));
  const byTest = (test: TestType) =>
    TESTS[test].groups.flatMap(({ key, label }) => {
      const members = people.filter((p) => {
        const code = p.codes[test];
        return code && (test === "mbti" ? code : code[0]) === key;
      });
      return members.length ? [{ key, label, members: members.map((m) => m.id), traits: countTraits(members) }] : [];
    });
  return { all, mbti: byTest("mbti"), disc: byTest("disc"), enneagram: byTest("enneagram") };
}

/** 검사를 하나라도 끝낸 사람을 지도용으로 바꾼다. withBirthday면 동명이인에 생일을 붙인다(관리자용). */
export function toMapPeople(
  students: { id: number; name: string; birthdate: string; role: Role }[],
  results: { student_id: number; test_type: TestType; result_json: TestResult }[],
  withBirthday = false,
): MapPerson[] {
  const codes = new Map<number, MapPerson["codes"]>();
  for (const r of results) {
    codes.set(r.student_id, { ...codes.get(r.student_id), [r.test_type]: viewResult(r.result_json).code });
  }
  return students.flatMap((s) => {
    const mine = codes.get(s.id);
    if (!mine) return [];
    const twins = withBirthday && students.filter((other) => other.name === s.name).length > 1;
    const name = twins ? `${s.name}(${s.birthdate.slice(5)})` : s.name;
    return [{ id: s.id, name: s.role === "teacher" ? `${name} 선생님` : name, codes: mine }];
  });
}

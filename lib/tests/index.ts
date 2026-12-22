import { DISC_CODES, DISC_PROFILES, discItems, scoreDisc, viewDisc } from "./disc";
import { ENNEAGRAM_PROFILES, enneagramItems, scoreEnneagram, viewEnneagram } from "./enneagram";
import { MBTI_PROFILES, mbtiItems, scoreMbti, viewMbti } from "./mbti";
import type { QuizItem, ResultView, TestResult, TestType } from "./types";

export * from "./types";

interface TestInfo {
  title: string;
  emoji: string;
  description: string;
  guide: string;
  items: QuizItem[];
  score: (answers: string[]) => TestResult;
  /** 어드민 그룹 보기에서 쓰는 유형 목록 */
  groups: { key: string; label: string }[];
}

export const TESTS: Record<TestType, TestInfo> = {
  mbti: {
    title: "MBTI 스타일",
    emoji: "🧭",
    description: "나는 어디서 에너지를 얻고 어떻게 결정할까?",
    guide: "둘 중 평소의 나와 더 가까운 쪽을 골라요.",
    items: mbtiItems,
    score: scoreMbti,
    groups: Object.entries(MBTI_PROFILES).map(([code, p]) => ({ key: code, label: `${code} ${p.name}` })),
  },
  disc: {
    title: "DISC",
    emoji: "🎯",
    description: "친구들과 함께할 때 나는 어떤 스타일일까?",
    guide: "넷 중 나와 가장 가까운 하나를 골라요.",
    items: discItems,
    score: scoreDisc,
    groups: DISC_CODES.map((c) => ({ key: c, label: `${c} ${DISC_PROFILES[c].trait}` })),
  },
  enneagram: {
    title: "애니어그램",
    emoji: "🌟",
    description: "내 마음 깊은 곳에서 나를 움직이는 힘은?",
    guide: "문장이 나와 얼마나 비슷한지 골라요.",
    items: enneagramItems,
    score: scoreEnneagram,
    groups: Object.entries(ENNEAGRAM_PROFILES).map(([n, p]) => ({ key: n, label: `${n}번 ${p.name}` })),
  },
};

/** 문항 수와 선택지가 모두 맞을 때만 true. 서버에서 채점 전에 확인한다. */
export function areValidAnswers(type: TestType, answers: unknown): answers is string[] {
  const { items } = TESTS[type];
  return (
    Array.isArray(answers) &&
    answers.length === items.length &&
    items.every((item, i) => item.options.some((option) => option.value === answers[i]))
  );
}

export function viewResult(result: TestResult): ResultView {
  switch (result.test) {
    case "mbti":
      return viewMbti(result);
    case "disc":
      return viewDisc(result);
    case "enneagram":
      return viewEnneagram(result);
  }
}

/** 어드민에서 묶는 기준이 되는 주유형 */
export function groupKey(result: TestResult): string {
  return result.test === "mbti" ? result.code : String(result.primary);
}

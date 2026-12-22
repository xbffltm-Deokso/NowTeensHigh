export const TEST_TYPES = ["mbti", "disc", "enneagram"] as const;
export type TestType = (typeof TEST_TYPES)[number];

export function isTestType(value: unknown): value is TestType {
  return TEST_TYPES.includes(value as TestType);
}

/** 화면에 보여 줄 문항. 답은 선택지의 value 문자열로 주고받는다. */
export interface QuizItem {
  text: string;
  options: { value: string; label: string }[];
}

export type Pole = "E" | "I" | "S" | "N" | "T" | "F" | "J" | "P";
export type DiscCode = "D" | "I" | "S" | "C";

export interface MbtiResult {
  test: "mbti";
  code: string;
  counts: Record<Pole, number>;
}

export interface DiscResult {
  test: "disc";
  primary: DiscCode;
  /** 20문항을 전부 한 유형으로 골랐으면 null */
  secondary: DiscCode | null;
  counts: Record<DiscCode, number>;
}

export interface EnneagramResult {
  test: "enneagram";
  primary: number;
  wing: number;
  /** scores[0]이 1번 유형. 각 3~15점 */
  scores: number[];
}

export type TestResult = MbtiResult | DiscResult | EnneagramResult;

export interface Profile {
  name: string;
  emoji: string;
  tagline: string;
  strengths: string[];
  inClass: string;
  growth: string;
}

export interface ResultView extends Profile {
  code: string;
  goodWith: { code: string; name: string }[];
  goodWithReason: string;
  /** 부유형, 날개, 동점 안내 등 */
  notes: string[];
  /** right가 있으면 양쪽 비율 막대, 없으면 한쪽 막대 */
  bars: { left: string; right?: string; percent: number; value: string }[];
}

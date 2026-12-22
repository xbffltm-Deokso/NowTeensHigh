import type { EnneagramResult, Profile, QuizItem, ResultView } from "./types";

const SCALE = ["전혀 아니에요", "아닌 편이에요", "보통이에요", "그런 편이에요", "완전 나예요"];

// 직접 만든 문항. 1~9번 유형이 차례로 한 문항씩, 세 바퀴 돈다.
const QUESTIONS: readonly string[] = [
  // 첫 바퀴
  "대충 끝낸 숙제를 보면 마음이 불편해서 다시 고친다.",
  "친구에게 필요한 게 뭔지 말하지 않아도 잘 알아챈다.",
  "목표를 세우고 이뤄 냈을 때 가장 살아 있는 기분이 든다.",
  "나는 다른 사람과 조금 다르다고 느낄 때가 많다.",
  "여럿이 놀기보다 관심 있는 것을 혼자 파고드는 시간이 좋다.",
  "새로운 일을 하기 전에 생길 수 있는 문제부터 떠올린다.",
  "재미있어 보이는 일이 너무 많아서 하나만 고르기 어렵다.",
  "누가 부당한 일을 당하면 참지 못하고 나선다.",
  "친구들이 다투면 양쪽 마음이 다 이해돼서 가운데에 선다.",
  // 둘째 바퀴
  "규칙은 모두를 위해 꼭 지켜야 한다고 생각한다.",
  "부탁을 받으면 내 일이 밀려도 도와주는 편이다.",
  "발표나 무대에서 멋지고 유능한 모습을 보여 주고 싶다.",
  "노래나 영화에 깊이 빠져 한참 여운을 느끼곤 한다.",
  "잘 모르는 이야기에는 끼어들기보다 먼저 관찰하고 알아본다.",
  "믿을 만한 사람이나 정해진 약속이 있을 때 마음이 놓인다.",
  "분위기가 가라앉으면 재미있는 걸 찾아 바꾸고 싶다.",
  "누가 이래라저래라 하는 것보다 내가 결정하는 게 좋다.",
  "의견이 있어도 분위기가 어색해질까 봐 그냥 넘어갈 때가 많다.",
  // 셋째 바퀴
  "실수하면 남이 뭐라 하기 전에 내가 먼저 나를 혼낸다.",
  "“네 덕분이야”라는 말을 들으면 하루 종일 행복하다.",
  "친구보다 뒤처진다고 느끼면 더 열심히 하게 된다.",
  "평범한 것보다 나만의 분위기와 취향이 드러나는 게 좋다.",
  "감정을 표현하기 전에 혼자 생각할 시간이 필요하다.",
  "중요한 결정은 여러 사람에게 물어보고 확인해야 안심된다.",
  "힘든 일이 있어도 다음에 있을 즐거운 일을 생각하며 넘긴다.",
  "약한 모습을 보이기보다 강하게 버티는 편이다.",
  "느긋하고 편안한 하루가 가장 좋은 하루다.",
];

export const enneagramItems: QuizItem[] = QUESTIONS.map((text) => ({
  text,
  options: SCALE.map((label, i) => ({ value: String(i + 1), label })),
}));

/** 원 위의 양옆 번호. 1의 양옆은 9와 2. */
const neighbors = (type: number): [number, number] => [type === 1 ? 9 : type - 1, type === 9 ? 1 : type + 1];

export function scoreEnneagram(answers: string[]): EnneagramResult {
  const scores = Array<number>(9).fill(0);
  answers.forEach((answer, i) => {
    scores[i % 9] += Number(answer);
  });
  const at = (type: number) => scores[type - 1];
  const wingSum = (type: number) => neighbors(type).reduce((sum, n) => sum + at(n), 0);
  // 동점이면 양옆 유형 점수까지 더 높은 쪽을 주유형으로 본다.
  const [primary] = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => at(b) - at(a) || wingSum(b) - wingSum(a));
  const [left, right] = neighbors(primary);
  return { test: "enneagram", primary, wing: at(left) >= at(right) ? left : right, scores };
}

interface EnneagramProfile extends Profile {
  accent: string;
  goodWith: number[];
  goodWithReason: string;
}

export const ENNEAGRAM_PROFILES: Record<number, EnneagramProfile> = {
  1: {
    name: "바른길 개혁가",
    emoji: "📏",
    tagline: "더 좋은 세상을 위해 옳은 일을 하고 싶은 친구예요.",
    strengths: ["정직하고 책임감이 강해요", "기준이 분명해요", "더 나아지려고 노력해요"],
    inClass: "정리정돈과 약속을 잘 지켜 모임의 기준이 되어 줘요.",
    growth: "실수해도 너는 소중한 사람이에요. 스스로에게도 친절해지세요.",
    accent: "바르게 해내려는 책임감",
    goodWith: [7, 9],
    goodWithReason: "7번은 웃음과 여유를, 9번은 편안함을 선물해 줘요.",
  },
  2: {
    name: "마음을 주는 도우미",
    emoji: "💝",
    tagline: "사랑을 나눌 때 가장 행복한 친구예요.",
    strengths: ["다정하고 정이 많아요", "필요를 빨리 알아채요", "아낌없이 응원해요"],
    inClass: "간식을 나눠 주고 표정이 어두운 친구에게 먼저 다가가요.",
    growth: "도움을 주지 않아도 사랑받을 수 있어요. 내가 원하는 것도 말해 보세요.",
    accent: "사람을 챙기는 따뜻함",
    goodWith: [4, 8],
    goodWithReason: "4번은 진짜 속마음을 나누게 하고, 8번은 나를 든든하게 지켜 줘요.",
  },
  3: {
    name: "빛나는 도전자",
    emoji: "🏆",
    tagline: "목표를 향해 멋지게 달려가는 친구예요.",
    strengths: ["목표를 이루는 힘이 있어요", "자신감과 적응력이 좋아요", "주변에 의욕을 불어넣어요"],
    inClass: "발표나 행사를 맡으면 기대보다 멋지게 해내요.",
    growth: "성과가 없어도 너는 충분해요. 쉬는 날과 솔직한 모습도 보여 주세요.",
    accent: "목표를 이루려는 열정",
    goodWith: [6, 9],
    goodWithReason: "6번은 믿음직한 한 팀이 되어 주고, 9번은 쉬어 갈 자리를 만들어 줘요.",
  },
  4: {
    name: "나만의 색 예술가",
    emoji: "🦋",
    tagline: "특별한 감성으로 세상을 바라보는 친구예요.",
    strengths: ["감수성이 깊어요", "개성과 창의력이 있어요", "슬픔에도 진심으로 공감해요"],
    inClass: "남들이 지나친 마음을 섬세한 말로 표현해 줘요.",
    growth: "남과 비교하지 말고 오늘 감사한 일을 하나 찾아보세요.",
    accent: "나만의 감성과 깊이",
    goodWith: [2, 5],
    goodWithReason: "2번은 마음을 따뜻하게 받아 주고, 5번은 깊은 대화를 함께해요.",
  },
  5: {
    name: "생각 깊은 탐구자",
    emoji: "🔍",
    tagline: "궁금한 건 끝까지 알아내는 지식 탐험가 친구예요.",
    strengths: ["집중력과 관찰력이 뛰어나요", "차분하고 객관적이에요", "아는 것이 깊어요"],
    inClass: "조용히 듣다가 핵심을 찌르는 한마디를 해요.",
    growth: "다 알지 못해도 일단 함께해 보세요. 부딪치며 배우는 것도 많아요.",
    accent: "깊이 파고드는 탐구심",
    goodWith: [4, 8],
    goodWithReason: "4번은 감정의 세계를 알려 주고, 8번은 생각을 행동으로 옮기게 도와줘요.",
  },
  6: {
    name: "든든한 의리파",
    emoji: "🛡️",
    tagline: "믿음과 의리로 함께하는 친구예요.",
    strengths: ["약속과 우정을 지켜요", "미리 준비해서 위험을 막아요", "팀을 위해 힘써요"],
    inClass: "준비물이 빠지지 않았는지 살피고 끝까지 남아 정리해요.",
    growth: "걱정의 대부분은 일어나지 않아요. 너의 판단을 조금 더 믿어 보세요.",
    accent: "미리 살피는 신중함과 의리",
    goodWith: [3, 9],
    goodWithReason: "3번은 자신감을 북돋아 주고, 9번은 불안한 마음을 가라앉혀 줘요.",
  },
  7: {
    name: "즐거운 모험가",
    emoji: "🎈",
    tagline: "매일을 축제처럼 만드는 친구예요.",
    strengths: ["밝고 낙천적이에요", "아이디어가 많아요", "새로운 경험을 즐겨요"],
    inClass: "“이거 재밌겠다!” 하며 모두를 새로운 활동으로 이끌어요.",
    growth: "힘든 감정도 피하지 말고 잠깐 머물러 보세요. 마음이 더 단단해져요.",
    accent: "새로운 것을 즐기는 유쾌함",
    goodWith: [1, 5],
    goodWithReason: "1번은 시작한 일을 마무리하게 돕고, 5번은 한 가지를 깊이 보는 재미를 알려 줘요.",
  },
  8: {
    name: "용감한 보호자",
    emoji: "🐯",
    tagline: "약한 친구 앞에 서 주는 힘 있는 친구예요.",
    strengths: ["용기 있고 당당해요", "내 사람을 확실히 지켜요", "솔직하고 뒤끝이 없어요"],
    inClass: "모두 눈치 볼 때 해야 할 말을 하고 소외된 친구를 챙겨요.",
    growth: "약한 모습을 보여도 괜찮아요. 부드러움도 강함이에요.",
    accent: "당당하게 나서는 힘",
    goodWith: [2, 5],
    goodWithReason: "2번은 부드러운 마음을 꺼내 주고, 5번은 한 번 더 생각할 시간을 줘요.",
  },
  9: {
    name: "평화로운 중재자",
    emoji: "🕊️",
    tagline: "함께 있으면 마음이 편해지는 친구예요.",
    strengths: ["누구의 이야기든 잘 들어 줘요", "다툼을 부드럽게 풀어요", "있는 그대로 받아 줘요"],
    inClass: "서로 다른 친구들을 자연스럽게 이어 주는 다리 같은 사람이에요.",
    growth: "“아무거나” 대신 “나는 이거!”라고 말해 보세요. 네 의견이 궁금해요.",
    accent: "모두를 품는 편안함",
    goodWith: [1, 3],
    goodWithReason: "1번은 방향을 잡아 주고, 3번은 시작할 힘을 줘요.",
  },
};

export function viewEnneagram(result: EnneagramResult): ResultView {
  const { primary, wing, scores } = result;
  const profile = ENNEAGRAM_PROFILES[primary];
  const [left, right] = neighbors(primary);
  const tied = scores.flatMap((s, i) => (i + 1 !== primary && s === scores[primary - 1] ? [i + 1] : []));
  const notes = [
    scores[left - 1] === scores[right - 1]
      ? `${left}번과 ${right}번 날개가 비슷해요. ${ENNEAGRAM_PROFILES[left].accent}도, ${ENNEAGRAM_PROFILES[right].accent}도 고루 가지고 있어요.`
      : `날개는 ${wing}번! ${ENNEAGRAM_PROFILES[wing].accent}도 함께 가지고 있어요.`,
  ];
  if (tied.length > 0) {
    notes.push(`${tied.join(", ")}번도 점수가 같아요. 어떤 설명이 더 나 같은지 친구들과 이야기해 보세요.`);
  }
  return {
    ...profile,
    name: `${primary}번 · ${profile.name}`,
    code: `${primary}w${wing}`,
    goodWith: profile.goodWith.map((n) => ({ code: `${n}번`, name: ENNEAGRAM_PROFILES[n].name })),
    notes,
    bars: scores.map((score, i) => ({
      left: `${i + 1}번 ${ENNEAGRAM_PROFILES[i + 1].name}`,
      percent: ((score - 3) / 12) * 100,
      value: `${score}점`,
    })),
  };
}

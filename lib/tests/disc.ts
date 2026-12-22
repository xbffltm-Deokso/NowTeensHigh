import type { DiscCode, DiscResult, Profile, QuizItem, ResultView } from "./types";

export const DISC_CODES: readonly DiscCode[] = ["D", "I", "S", "C"];

// 직접 만든 문항. 선택지는 [D, I, S, C] 순서로 적고, 화면에서는 문항마다 순서를 돌린다.
const QUESTIONS: readonly (readonly [string, string, string, string, string])[] = [
  ["조별 과제가 시작됐어요. 나는?", "“이렇게 하자!” 하고 방향을 정한다", "재밌는 아이디어로 분위기를 띄운다", "친구들 의견을 듣고 맞춰 준다", "주제와 평가 기준부터 꼼꼼히 읽는다"],
  ["친구들이 말하는 나는?", "추진력 있는 친구", "같이 있으면 즐거운 친구", "편하고 다정한 친구", "정확하고 신중한 친구"],
  ["체육대회에서 나의 모습은?", "무조건 이긴다! 승부욕 폭발", "목이 터져라 응원한다", "뒤에서 물과 짐을 챙긴다", "이길 작전을 분석한다"],
  ["갑자기 문제가 생기면?", "바로 나서서 해결한다", "주변 친구들에게 알리고 함께 푼다", "침착하게 상황이 가라앉길 기다린다", "원인이 무엇인지 먼저 찾아본다"],
  ["반 모임에서 가장 신나는 순간은?", "어려운 미션을 성공했을 때", "다 같이 웃고 떠들 때", "서로 속마음을 나눌 때", "몰랐던 걸 새로 알게 됐을 때"],
  ["나를 가장 힘들게 하는 것은?", "내 마음대로 할 수 없는 상황", "아무도 나에게 관심이 없는 상황", "갑자기 모든 게 바뀌는 상황", "기준 없이 대충 하는 상황"],
  ["친구와 의견이 다를 때 나는?", "내 생각을 분명하게 말한다", "농담을 섞어 부드럽게 설득한다", "웬만하면 친구에게 맞춘다", "이유와 근거를 들어 설명한다"],
  ["새 학기 첫날, 나는?", "하고 싶은 역할에 바로 손든다", "여기저기 인사하며 친구를 만든다", "옆자리 친구와 천천히 친해진다", "조용히 반 분위기를 관찰한다"],
  ["수련회에서 맡고 싶은 역할은?", "전체를 이끄는 조장", "레크리에이션 진행", "조원을 챙기는 도우미", "일정과 준비물 관리"],
  ["시험 공부를 할 때 나는?", "목표 점수를 정하고 밀어붙인다", "친구와 서로 설명하며 공부한다", "늘 하던 방식대로 꾸준히 한다", "정리 노트를 완벽하게 만든다"],
  ["듣고 싶은 칭찬은?", "“역시 네가 하니까 되네!”", "“너 진짜 재밌다!”", "“네가 있어서 든든해”", "“어쩜 이렇게 꼼꼼해?”"],
  ["단톡방에서 나는?", "결론을 빨리 정리한다", "이모티콘과 드립을 담당한다", "읽고 따뜻하게 반응해 준다", "필요한 정보를 정확히 올린다"],
  ["친구가 고민을 털어놓으면?", "해결 방법을 딱 알려 준다", "기분이 풀리게 웃겨 준다", "끝까지 조용히 들어 준다", "상황을 자세히 묻고 함께 따져 본다"],
  ["메뉴를 고를 때 나는?", "빨리 정하고 바로 주문한다", "새롭고 특이한 메뉴에 도전한다", "친구들이 먹고 싶은 걸로 한다", "후기와 가격을 비교해 본다"],
  ["찬양제를 준비한다면?", "목표를 세우고 연습을 이끈다", "무대에서 끼를 마음껏 보여 준다", "내 파트를 성실하게 연습한다", "음정과 박자를 하나하나 맞춘다"],
  ["실수했을 때 나는?", "“다음엔 이긴다!” 하고 다시 도전한다", "웃어넘기고 금방 잊는다", "혹시 누가 불편했을까 걱정한다", "왜 틀렸는지 계속 되짚어 본다"],
  ["주말에 더 끌리는 계획은?", "새로운 기록에 도전하기", "친구들과 북적북적 놀기", "친한 친구와 느긋하게 쉬기", "좋아하는 분야를 깊이 파기"],
  ["모임에서 결정이 늦어지면?", "답답해서 내가 정리한다", "분위기가 처지지 않게 말을 건다", "모두 괜찮은지 기다려 준다", "선택지를 표로 비교하고 싶다"],
  ["나의 말투에 가까운 것은?", "짧고 분명하게", "표정과 손짓까지 풍부하게", "부드럽고 차분하게", "정확하고 조리 있게"],
  ["내가 더 되고 싶은 사람은?", "큰일을 해내는 사람", "많은 사람에게 기쁨을 주는 사람", "곁을 오래 지켜 주는 사람", "한 분야를 제대로 아는 사람"],
];

export const discItems: QuizItem[] = QUESTIONS.map(([text, ...labels], index) => ({
  text,
  options: DISC_CODES.map((_, i) => {
    const pick = (i + index) % 4;
    return { value: DISC_CODES[pick], label: labels[pick] };
  }),
}));

export function scoreDisc(answers: string[]): DiscResult {
  const counts: Record<DiscCode, number> = { D: 0, I: 0, S: 0, C: 0 };
  for (const answer of answers) counts[answer as DiscCode] += 1;
  // 동점이면 더 나중에 고른 유형을 앞에 둔다. 특정 유형이 늘 유리해지지 않게 하기 위해서다.
  const [primary, second] = [...DISC_CODES].sort(
    (a, b) => counts[b] - counts[a] || answers.lastIndexOf(b) - answers.lastIndexOf(a),
  );
  return { test: "disc", primary, secondary: counts[second] > 0 ? second : null, counts };
}

interface DiscProfile extends Profile {
  trait: string;
  /** 부유형일 때 더해지는 모습 */
  accent: string;
  goodWith: DiscCode[];
  goodWithReason: string;
}

export const DISC_PROFILES: Record<DiscCode, DiscProfile> = {
  D: {
    name: "돌파하는 리더",
    trait: "주도형",
    emoji: "🦁",
    tagline: "목표가 보이면 망설이지 않고 달려가는 친구예요.",
    strengths: ["결단이 빠르고 용감해요", "어려운 일에 앞장서요", "솔직하고 분명하게 말해요"],
    inClass: "모두 머뭇거릴 때 먼저 손을 들고 방향을 잡아 줘요.",
    growth: "친구의 속도에 한 번만 맞춰 보세요. 먼저 물어보면 리더십이 더 빛나요.",
    accent: "목표를 향해 밀고 나가는 추진력",
    goodWith: ["S", "C"],
    goodWithReason: "S는 내 추진력에 따뜻함을, C는 꼼꼼함을 더해 줘요.",
  },
  I: {
    name: "에너지 넘치는 분위기 메이커",
    trait: "사교형",
    emoji: "🐬",
    tagline: "어디서든 웃음과 활기를 퍼뜨리는 친구예요.",
    strengths: ["처음 만난 사람과도 금방 친해져요", "긍정적이고 표현이 풍부해요", "친구들에게 의욕을 줘요"],
    inClass: "어색한 공기를 단번에 깨고 모두를 대화로 끌어들여요.",
    growth: "말하기 전에 한 박자 쉬고 들어 보세요. 약속은 메모해 두면 더 믿음직해요.",
    accent: "사람들을 즐겁게 하는 밝은 에너지",
    goodWith: ["S", "C"],
    goodWithReason: "S는 내 이야기를 편안하게 들어 주고, C는 내 아이디어를 현실로 만들어 줘요.",
  },
  S: {
    name: "한결같은 버팀목",
    trait: "안정형",
    emoji: "🐻",
    tagline: "늘 그 자리에서 친구를 지켜 주는 친구예요.",
    strengths: ["이야기를 잘 들어 줘요", "꾸준하고 믿음직해요", "갈등을 부드럽게 풀어요"],
    inClass: "튀지 않아도 네가 있으면 모임이 편안해져요. 빈자리가 가장 크게 느껴지는 사람이에요.",
    growth: "“나는 이게 좋아”라고 먼저 말해 보세요. 작은 변화도 즐거울 수 있어요.",
    accent: "주변을 편안하게 만드는 다정함",
    goodWith: ["D", "I"],
    goodWithReason: "D는 망설일 때 용기를 주고, I는 새로운 즐거움을 보여 줘요.",
  },
  C: {
    name: "정확한 분석가",
    trait: "신중형",
    emoji: "🦉",
    tagline: "제대로 알고 제대로 해내는 친구예요.",
    strengths: ["세밀한 부분까지 놓치지 않아요", "논리적으로 생각해요", "맡은 일의 완성도가 높아요"],
    inClass: "질문에 깊이 있는 답을 하고, 준비가 필요한 일에서 큰 힘이 돼요.",
    growth: "80점이어도 일단 보여 주세요. 함께 고치면 더 빨리 좋아져요.",
    accent: "꼼꼼하게 확인하는 신중함",
    goodWith: ["D", "I"],
    goodWithReason: "D는 결정을 도와주고, I는 긴장을 풀어 줘요.",
  },
};

export function viewDisc(result: DiscResult): ResultView {
  const { primary, secondary, counts } = result;
  const profile = DISC_PROFILES[primary];
  const notes: string[] = [];
  if (secondary) {
    const sub = DISC_PROFILES[secondary];
    notes.push(`부유형은 ${secondary}(${sub.trait})! ${sub.accent}도 함께 가지고 있어요.`);
    if (counts[primary] === counts[secondary]) {
      notes.push(`${primary}와 ${secondary}의 점수가 같아요. 두 유형의 설명을 모두 읽어 보세요.`);
    }
  } else {
    notes.push(`모든 문항에서 ${primary}를 골랐어요. 아주 뚜렷한 ${profile.trait}이에요!`);
  }
  return {
    ...profile,
    name: `${profile.trait} · ${profile.name}`,
    code: `${primary}${secondary ?? ""}`,
    goodWith: profile.goodWith.map((c) => ({ code: c, name: DISC_PROFILES[c].trait })),
    notes,
    bars: DISC_CODES.map((c) => ({
      left: `${c} ${DISC_PROFILES[c].trait}`,
      percent: (counts[c] / QUESTIONS.length) * 100,
      value: `${counts[c]}개`,
    })),
  };
}

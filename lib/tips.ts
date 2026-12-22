import { DISC_PROFILES } from "./tests/disc";
import { ENNEAGRAM_PROFILES } from "./tests/enneagram";
import { TEST_TYPES, type DiscCode, type TestType } from "./tests/types";
import { LETTERS, type MapPerson } from "./typemap";

/** 이런 친구를 대할 때의 팁. 유형 설명을 바탕으로 쓴 일반적인 배려이고, 검증된 처방은 아니다. */
interface Tip {
  /** 이렇게 해 주세요 */
  please: string[];
  /** 이건 조심해 주세요 */
  careful: string;
  /** 건네기 좋은 말 */
  say: string;
}

const TIPS: Record<TestType, Record<string, Tip>> = {
  mbti: {
    E: {
      please: ["이야기할 때 표정과 말로 반응해 주세요", "같이 하는 활동에 먼저 불러 주세요"],
      careful: "말없이 있으면 화난 줄 알 수 있어요. 쉬고 싶을 땐 쉬고 싶다고 말해 주세요.",
      say: "그래서 어떻게 됐어? 더 들려줘!",
    },
    I: {
      please: ["대답할 때까지 조금 기다려 주세요", "여럿이 있을 때보다 둘이 있을 때 말을 걸어 보세요"],
      careful: "“왜 이렇게 조용해?”라는 말은 부담이 될 수 있어요.",
      say: "천천히 생각하고 나중에 말해 줘도 돼.",
    },
    S: {
      please: ["언제, 어디서, 무엇을 할지 구체적으로 말해 주세요", "예를 들어 설명해 주세요"],
      careful: "“대충 알아서 해 줘”는 답답할 수 있어요.",
      say: "우리 뭐부터 하면 좋을까?",
    },
    N: {
      please: ["엉뚱해 보이는 생각도 끝까지 들어 주세요", "왜 하는지, 무슨 뜻이 있는지 함께 이야기해 보세요"],
      careful: "“그게 말이 돼?” 하고 바로 자르지 말아 주세요.",
      say: "그 생각 재밌다. 어떻게 떠올린 거야?",
    },
    T: {
      please: ["부탁이나 의견은 이유와 함께 말해 주세요", "서운한 일은 돌려 말하지 말고 차분히 알려 주세요"],
      careful: "해결책부터 말해도 차가운 게 아니라 도우려는 마음일 수 있어요.",
      say: "네 생각은 어때? 솔직하게 말해 줘.",
    },
    F: {
      please: ["해결책보다 “그랬구나”를 먼저 말해 주세요", "고마운 마음을 말로 표현해 주세요"],
      careful: "맞는 말이라도 말투가 날카로우면 오래 마음에 남을 수 있어요.",
      say: "그랬구나, 속상했겠다.",
    },
    J: {
      please: ["약속 시간을 지켜 주세요", "계획이 바뀌면 되도록 빨리 알려 주세요"],
      careful: "갑자기 일정을 바꾸면 당황할 수 있어요.",
      say: "미리 정해 두자. 몇 시가 좋아?",
    },
    P: {
      please: ["고를 수 있는 여지를 남겨 주세요", "꼭 지켜야 할 것은 한두 가지만 분명히 말해 주세요"],
      careful: "“왜 계획대로 안 해?”라고 몰아붙이지 말아 주세요.",
      say: "이것만 지키면 나머지는 네 방식대로 해도 좋아.",
    },
  },
  disc: {
    D: {
      please: ["하고 싶은 말의 핵심부터 말해 주세요", "맡길 일은 믿고 맡겨 주세요"],
      careful: "말이 짧고 세게 들려도 화난 게 아닐 수 있어요. 싫은 건 싫다고 분명히 말해도 괜찮아요.",
      say: "이 부분은 네가 맡아 줄래?",
    },
    I: {
      please: ["이야기에 크게 웃고 맞장구쳐 주세요", "잘한 점을 그 자리에서 칭찬해 주세요"],
      careful: "여러 사람 앞에서 면박을 주지 말아 주세요. 약속은 메시지로 한 번 더 알려 주면 좋아요.",
      say: "너랑 있으면 진짜 재밌다!",
    },
    S: {
      please: ["갑자기 정하지 말고 미리 물어봐 주세요", "늘 해 주던 일에도 고맙다고 말해 주세요"],
      careful: "“괜찮아”라고 해도 정말 괜찮은지 한 번 더 물어봐 주세요.",
      say: "너는 어떻게 하고 싶어? 네 의견도 궁금해.",
    },
    C: {
      please: ["필요한 정보를 빠짐없이 알려 주세요", "꼼꼼히 확인할 시간을 주세요"],
      careful: "질문이 많아도 따지는 게 아니라 제대로 하고 싶은 것일 수 있어요.",
      say: "꼼꼼하게 봐 줘서 고마워.",
    },
  },
  enneagram: {
    1: {
      please: ["약속과 규칙을 함께 지켜 주세요", "애쓴 것을 알아주세요"],
      careful: "실수했을 때 놀리지 말아 주세요. 이미 스스로 많이 속상할 수 있어요.",
      say: "이 정도면 충분히 잘했어.",
    },
    2: {
      please: ["도움을 받으면 고맙다고 꼭 말해 주세요", "이번에는 내가 먼저 챙겨 주세요"],
      careful: "잘 도와준다고 당연하게 여기지 말아 주세요.",
      say: "너는 뭐 필요한 거 없어?",
    },
    3: {
      please: ["노력한 과정까지 칭찬해 주세요", "잘하지 못한 날에도 똑같이 대해 주세요"],
      careful: "다른 친구와 성적이나 결과를 비교하지 말아 주세요.",
      say: "잘해서가 아니라 그냥 네가 좋아.",
    },
    4: {
      please: ["느낀 것을 끝까지 들어 주세요", "그 친구만의 취향을 존중해 주세요"],
      careful: "“너무 예민한 거 아니야?”라는 말은 상처가 될 수 있어요.",
      say: "너는 그렇게 느꼈구나. 더 말해 줄래?",
    },
    5: {
      please: ["혼자 있는 시간을 존중해 주세요", "좋아하는 주제를 물어봐 주세요"],
      careful: "갑자기 많은 사람 앞에서 말을 시키지 말아 주세요.",
      say: "이거 너 잘 알지? 좀 알려 줘.",
    },
    6: {
      please: ["한번 한 약속은 꼭 지켜 주세요", "걱정을 말하면 함께 확인해 주세요"],
      careful: "“별걸 다 걱정해”라고 넘기지 말아 주세요.",
      say: "걱정되면 같이 해 보자.",
    },
    7: {
      please: ["새로운 제안을 함께 즐겨 주세요", "힘든 이야기를 꺼내면 가만히 들어 주세요"],
      careful: "늘 밝아 보여도 힘들 때가 있어요. 밝은 모습만 기대하지 말아 주세요.",
      say: "재밌겠다! 그런데 너 요즘 괜찮아?",
    },
    8: {
      please: ["할 말은 숨기지 말고 솔직하게 해 주세요", "챙겨 준 마음을 알아주세요"],
      careful: "뒤에서 말하거나 속이면 크게 실망할 수 있어요.",
      say: "솔직하게 말할게. 네 편에서 하는 말이야.",
    },
    9: {
      please: ["의견을 물어보고 답을 기다려 주세요", "편안한 분위기에서 이야기해 주세요"],
      careful: "“아무거나”라고 해도 원하는 것이 있을 수 있어요. 재촉하지 말고 다시 물어봐 주세요.",
      say: "둘 중에 뭐가 더 좋아? 네가 골라 줘.",
    },
  },
};

const PAIRS = ["EI", "SN", "TF", "JP"];

export interface OtherType extends Tip {
  test: TestType;
  label: string;
  names: string[];
}

/** 나와 다른 유형마다 팁과 그 유형인 사람. 내가 끝낸 검사만 비교한다. */
export function otherTypesOf(me: MapPerson, people: MapPerson[]): OtherType[] {
  const others = people.filter((p) => p.id !== me.id);
  return TEST_TYPES.flatMap((test) => {
    const mine = me.codes[test];
    if (!mine) return [];
    // MBTI는 네 글자를 하나씩, 나머지는 주유형을 본다.
    const keys =
      test === "mbti"
        ? [...mine].map((letter, i) => PAIRS[i].replace(letter, ""))
        : Object.keys(TIPS[test]).filter((key) => key !== mine[0]);
    return keys.map((key) => ({
      ...TIPS[test][key],
      test,
      label: labelOf(test, key),
      names: others.filter((p) => (test === "mbti" ? p.codes.mbti?.includes(key) : p.codes[test]?.[0] === key)).map((p) => p.name),
    }));
  });
}

function labelOf(test: TestType, key: string) {
  if (test === "mbti") return LETTERS[key];
  if (test === "disc") return DISC_PROFILES[key as DiscCode].trait;
  return `${key}번 ${ENNEAGRAM_PROFILES[Number(key)].name}`;
}

// 문항 수와 채점 규칙 확인: node scripts/check-scoring.mjs (Node 22.18 이상)
import assert from "node:assert/strict";
import { DISC_PROFILES, discItems, scoreDisc, viewDisc } from "../lib/tests/disc.ts";
import { enneagramItems, scoreEnneagram, viewEnneagram } from "../lib/tests/enneagram.ts";
import { AXES, MBTI_BEST, MBTI_PROFILES, mbtiItems, scoreMbti, viewMbti } from "../lib/tests/mbti.ts";

// MBTI: 축마다 6문항, 마지막 4문항은 축 순서대로
assert.equal(mbtiItems.length, 24);
const axisOf = (item) => AXES.findIndex((axis) => item.options.every((o) => axis.includes(o.value)));
AXES.forEach((_, i) => assert.equal(mbtiItems.filter((item) => axisOf(item) === i).length, 6));
assert.deepEqual(mbtiItems.slice(-4).map(axisOf), [0, 1, 2, 3]);

// 16유형이 모두 나오고 설명과 대칭 궁합표가 있다
assert.equal(Object.keys(MBTI_PROFILES).length, 16);
for (const code of Object.keys(MBTI_PROFILES)) {
  const answers = mbtiItems.map((item) => item.options.find((o) => code.includes(o.value)).value);
  assert.equal(viewMbti(scoreMbti(answers)).code, code);
  for (const other of MBTI_BEST[code]) assert.ok(MBTI_BEST[other].includes(code), `${code}-${other}`);
}
// 3:3 동점이면 마지막 문항을 따른다
const seen = [0, 0, 0, 0];
const tie = mbtiItems.map((item) => {
  const axis = axisOf(item);
  return AXES[axis][seen[axis]++ < 3 ? 0 : 1];
});
assert.equal(scoreMbti(tie).code, "INFP");
assert.equal(viewMbti(scoreMbti(tie)).notes.length, 4);

// DISC
assert.equal(discItems.length, 20);
for (const item of discItems) assert.equal(new Set(item.options.map((o) => o.value)).size, 4);
for (const code of Object.keys(DISC_PROFILES)) {
  const result = scoreDisc(Array(20).fill(code));
  assert.deepEqual([result.primary, result.secondary], [code, null]);
}
assert.equal(viewDisc(scoreDisc([...Array(12).fill("S"), ...Array(8).fill("C")])).code, "SC");

// 애니어그램
assert.equal(enneagramItems.length, 27);
for (let type = 1; type <= 9; type++) {
  const next = (type % 9) + 1;
  const answers = enneagramItems.map((_, i) => ((i % 9) + 1 === type ? "5" : (i % 9) + 1 === next ? "4" : "1"));
  assert.equal(viewEnneagram(scoreEnneagram(answers)).code, `${type}w${next}`);
}
assert.ok(viewEnneagram(scoreEnneagram(Array(27).fill("3"))).notes.length === 2);

console.log("채점 확인 통과");

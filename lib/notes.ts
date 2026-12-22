/** 쪽지 한 통의 최대 글자 수 */
export const NOTE_MAX = 500;
export const NOTE_FRIEND = "익명의 친구";
/** 이 날수 동안 새 쪽지가 없는 대화는 백업한 뒤 지운다. */
export const NOTE_QUIET_DAYS = 10;
export const NOTE_BLOCKED = "쪽지 기능이 정지됐어요. 받은 쪽지는 볼 수 있지만 보낼 수는 없어요.";
/** 한 학생이 1분 동안 보낼 수 있는 쪽지 수 */
export const NOTE_PER_MINUTE = 10;

/** 대화 주소(UUID) 모양인지 */
export function isThreadId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
}

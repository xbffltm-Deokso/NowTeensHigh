"use client";

import { blockNotesAction } from "@/app/actions";

/** 관리자가 한 학생의 쪽지 보내기를 정지하거나 다시 푼다. */
export function NoteBlockButton({ studentId, name, blocked }: { studentId: number; name: string; blocked: boolean }) {
  return (
    <form
      action={blockNotesAction}
      onSubmit={(e) => {
        const question = blocked
          ? `${name}의 쪽지 정지를 풀까요?`
          : `${name}의 쪽지 기능을 정지할까요?\n풀어 줄 때까지 새 쪽지와 답장을 보낼 수 없습니다.`;
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="blocked" value={blocked ? "false" : "true"} />
      <button className={blocked ? "button small" : "button small ghost"}>{blocked ? "쪽지 정지 풀기" : "쪽지 정지"}</button>
    </form>
  );
}

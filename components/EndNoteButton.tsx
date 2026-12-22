"use client";

import { endNoteAction } from "@/app/actions";

export function EndNoteButton({ threadId }: { threadId: string }) {
  return (
    <form
      action={endNoteAction}
      onSubmit={(e) => {
        if (!window.confirm("이 쪽지를 그만할까요?\n두 사람 모두에게서 대화가 사라지고 다시 이어 갈 수 없어요.")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="threadId" value={threadId} />
      <button className="button ghost">쪽지 그만하기</button>
    </form>
  );
}

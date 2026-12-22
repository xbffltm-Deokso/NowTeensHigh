"use client";

import { useState, useTransition } from "react";
import { replyCounselingAction } from "@/app/actions";
import { COUNSELING_MAX } from "@/lib/counseling";

export function ReplyForm({ postId, reply }: { postId: number; reply: string | null }) {
  const [text, setText] = useState(reply ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const unchanged = text.trim() === (reply ?? "");

  function submit() {
    setError(undefined);
    startTransition(async () => {
      try {
        setError((await replyCounselingAction(postId, text)).error);
      } catch {
        setError("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    });
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label>
        답글
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={COUNSELING_MAX}
          readOnly={pending}
          required
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button small" disabled={pending || unchanged || !text.trim()}>
        {pending ? "저장 중…" : reply ? "답글 고치기" : "답글 남기기"}
      </button>
    </form>
  );
}

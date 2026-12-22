"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendNoteAction } from "@/app/actions";
import { NOTE_MAX } from "@/lib/notes";

/** threadId가 없으면 아무에게나 새 쪽지를 보내고, 있으면 그 대화를 이어 간다. */
export function NoteForm({ threadId }: { threadId?: string }) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await sendNoteAction(threadId ?? null, content);
        setError(result.error);
        if (result.threadId) {
          setContent("");
          if (!threadId) router.push(`/notes/${result.threadId}`);
        }
      } catch {
        setError("보내지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    });
  }

  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label>
        {threadId ? "답장 쓰기" : "누군가에게 쪽지 보내기"}
        <textarea
          className="note-input"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={threadId ? "따뜻한 한마디를 적어 주세요." : "안녕! 오늘 하루 어땠어?"}
          maxLength={NOTE_MAX}
          readOnly={pending}
          required
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={pending || !content.trim()}>
        {pending ? "보내는 중…" : threadId ? "보내기" : "아무에게나 보내기"}
      </button>
    </form>
  );
}

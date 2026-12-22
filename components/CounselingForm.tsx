"use client";

import { useState, useTransition } from "react";
import { createCounselingAction } from "@/app/actions";
import { COUNSELING_MAX } from "@/lib/counseling";

export function CounselingForm() {
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      try {
        const result = await createCounselingAction(content, anonymous);
        setError(result.error);
        if (!result.error) {
          setContent("");
          setSaved(true);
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
        나누고 싶은 이야기
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="편하게 적어 주세요."
          maxLength={COUNSELING_MAX}
          readOnly={pending}
          required
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={anonymous}
          disabled={pending}
          onChange={(e) => setAnonymous(e.target.checked)}
        />
        익명으로 보내기
      </label>
      <p className="muted">
        익명으로 보내면 관리자 화면에 이름이 나오지 않아요. 답글을 나에게만 보여 주기 위해 글은 내 계정에 연결되어
        저장돼요.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="notice" role="status">
          잘 보냈어요. 답글이 오면 이 화면에서 볼 수 있어요.
        </p>
      )}
      <button className="button" disabled={pending || !content.trim()}>
        {pending ? "보내는 중…" : anonymous ? "익명으로 보내기" : "이름과 함께 보내기"}
      </button>
    </form>
  );
}

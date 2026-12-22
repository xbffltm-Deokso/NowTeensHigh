"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { submitTestAction } from "@/app/actions";
import { Mascot } from "@/components/Mascot";
import type { QuizItem, TestType } from "@/lib/tests/types";

interface Props {
  type: TestType;
  title: string;
  guide: string;
  items: QuizItem[];
}

export function QuizRunner({ type, title, guide, items }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const lastPick = useRef(0);

  const item = items[index];
  const isLast = index === items.length - 1;
  const answered = answers.length;

  function pick(value: string) {
    // 빠르게 두 번 눌러 다음 문항까지 답하는 실수를 막는다.
    const now = Date.now();
    if (now - lastPick.current < 300) return;
    lastPick.current = now;

    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    if (!isLast) setIndex(index + 1);
  }

  function submit() {
    setError(undefined);
    startTransition(async () => {
      const result = await submitTestAction(type, answers);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <main className={`page ${type}`}>
      <header className="topbar">
        <h1 className="quiz-title">{title}</h1>
        <Link className="button small ghost" href="/profile">
          그만하기
        </Link>
      </header>

      <div
        className="track"
        role="progressbar"
        aria-label="진행률"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={answered}
      >
        <div className="fill" style={{ width: `${(answered / items.length) * 100}%` }} />
      </div>

      <section className="quiz" key={index}>
        <p className="quiz-count">
          {index + 1} / {items.length} · {guide}
        </p>
        <div className="question">
          <Mascot type={type} code="" hidden />
          <h2 aria-live="polite">{item.text}</h2>
        </div>
        <div className="options">
          {item.options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`option${answers[index] === option.value ? " selected" : ""}`}
              aria-pressed={answers[index] === option.value}
              disabled={pending}
              onClick={() => pick(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="row">
        <button
          type="button"
          className="button ghost"
          disabled={index === 0 || pending}
          onClick={() => setIndex(index - 1)}
        >
          이전
        </button>
        {isLast ? (
          <button type="button" className="button" disabled={answered < items.length || pending} onClick={submit}>
            {pending ? "결과 만드는 중…" : "결과 보기"}
          </button>
        ) : (
          <button
            type="button"
            className="button ghost"
            disabled={answers[index] === undefined}
            onClick={() => setIndex(index + 1)}
          >
            다음
          </button>
        )}
      </div>
    </main>
  );
}

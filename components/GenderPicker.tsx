"use client";

import { useState, useTransition } from "react";
import { saveGenderAction } from "@/app/actions";
import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/gender";

/** 프로필에서 성별을 고르면 바로 저장한다. */
export function GenderPicker({ gender }: { gender: Gender | null }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function save(next: Gender) {
    setError(undefined);
    startTransition(async () => {
      try {
        setError((await saveGenderAction(next)).error);
      } catch {
        setError("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div className="role-picker" role="group" aria-label="성별">
      <strong>성별</strong>
      <div className="row">
        {GENDERS.map((g) => (
          <button
            key={g}
            type="button"
            className={`option center${gender === g ? " selected" : ""}`}
            aria-pressed={gender === g}
            disabled={pending}
            onClick={() => save(g)}
          >
            {GENDER_LABELS[g]}
          </button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

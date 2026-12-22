"use client";

import { useActionState } from "react";
import { adminLoginAction } from "@/app/actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLoginAction, {});
  return (
    <form action={action} className="card form">
      <label>
        관리자 비밀번호
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button" disabled={pending}>
        {pending ? "확인 중…" : "들어가기"}
      </button>
    </form>
  );
}

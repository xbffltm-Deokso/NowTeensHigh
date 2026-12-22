"use client";

import { resetPinAction } from "@/app/actions";

export function ResetPinButton({ studentId, name }: { studentId: number; name: string }) {
  return (
    <form
      action={resetPinAction}
      onSubmit={(e) => {
        if (!window.confirm(`${name}님의 비밀번호를 초기화할까요?\n다음 로그인 때 새 비밀번호를 정하게 됩니다.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="studentId" value={studentId} />
      <button className="button small ghost">비밀번호 초기화</button>
    </form>
  );
}

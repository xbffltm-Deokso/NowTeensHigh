"use client";

import { useActionState, useEffect, useState } from "react";
import { loginAction, type LoginState } from "@/app/actions";
import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/gender";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/roles";

const initialState: LoginState = { step: "login" };

const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

/** 숫자만 쳐도 2009-03-15 모양이 되게 한다. */
function formatBirthdate(value: string): string {
  const d = digits(value, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join("-");
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);
  const [step, setStep] = useState<LoginState["step"]>("login");
  const [name, setName] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [role, setRole] = useState<Role>();
  const [gender, setGender] = useState<Gender>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    setStep(state.step);
    setError(state.error);
    setPinConfirm("");
    // 처음 등록할 때는 방금 입력한 비밀번호를 그대로 두고 한 번 더만 묻는다.
    if (state.error || state.step === "set-pin") setPin("");
  }, [state]);

  const isLogin = step === "login";

  return (
    <form action={action} className="card form">
      <input type="hidden" name="step" value={step} />

      {step === "register" && (
        <p className="notice" role="status">
          처음 왔네요, 반가워요! 이름과 생년월일이 맞는지 보고, 학생인지 선생님인지 고른 다음 비밀번호를
          한 번 더 입력해 주세요.
        </p>
      )}
      {step === "set-pin" && (
        <p className="notice" role="status">
          비밀번호가 초기화됐어요. 새로 쓸 숫자 4자리를 정해 주세요.
        </p>
      )}

      {step === "register" && (
        <div className="role-picker" role="group" aria-label="학생/선생님 구분">
          <strong>나는</strong>
          {/* 제출 뒤 폼이 초기화돼도 선택이 풀리지 않게 라디오 대신 숨은 입력으로 보낸다. */}
          <input type="hidden" name="role" value={role ?? ""} />
          <div className="row">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                className={`option center${role === r ? " selected" : ""}`}
                aria-pressed={role === r}
                onClick={() => setRole(r)}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
        </div>
      )}
      {step === "register" && (
        <div className="role-picker" role="group" aria-label="성별">
          <strong>성별 (안 골라도 돼요)</strong>
          <input type="hidden" name="gender" value={gender ?? ""} />
          <div className="row">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                className={`option center${gender === g ? " selected" : ""}`}
                aria-pressed={gender === g}
                onClick={() => setGender(gender === g ? undefined : g)}
              >
                {GENDER_LABELS[g]}
              </button>
            ))}
          </div>
        </div>
      )}

      <label>
        이름
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          readOnly={!isLogin}
          placeholder="홍길동"
          autoComplete="name"
          maxLength={30}
          required
        />
      </label>

      <label>
        생년월일
        <input
          name="birthdate"
          value={birthdate}
          onChange={(e) => setBirthdate(formatBirthdate(e.target.value))}
          readOnly={!isLogin}
          placeholder="2009-03-15"
          inputMode="numeric"
          autoComplete="bday"
          pattern="\d{4}-\d{2}-\d{2}"
          title="2009-03-15처럼 입력해 주세요"
          required
        />
      </label>

      <label>
        {step === "set-pin" ? "새 비밀번호 (숫자 4자리)" : "비밀번호 (숫자 4자리)"}
        <input
          name="pin"
          type="password"
          value={pin}
          onChange={(e) => setPin(digits(e.target.value, 4))}
          placeholder="••••"
          inputMode="numeric"
          autoComplete={isLogin ? "current-password" : "new-password"}
          pattern="\d{4}"
          title="숫자 4자리"
          required
        />
      </label>

      {!isLogin && (
        <label>
          비밀번호 한 번 더
          <input
            name="pinConfirm"
            type="password"
            value={pinConfirm}
            onChange={(e) => setPinConfirm(digits(e.target.value, 4))}
            placeholder="••••"
            inputMode="numeric"
            autoComplete="new-password"
            pattern="\d{4}"
            title="숫자 4자리"
            required
          />
        </label>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <button className="button" disabled={pending || (step === "register" && !role)}>
        {pending ? "잠시만요…" : isLogin ? "시작하기" : step === "register" ? "등록하고 시작하기" : "비밀번호 정하기"}
      </button>

      {isLogin ? (
        <p className="muted center">처음이어도 똑같이 입력하면 돼요. 비밀번호를 잊었다면 선생님께 말해 주세요.</p>
      ) : (
        <button
          type="button"
          className="button ghost"
          onClick={() => {
            setStep("login");
            setError(undefined);
            setPin("");
          }}
        >
          이름·생년월일 고치기
        </button>
      )}
    </form>
  );
}

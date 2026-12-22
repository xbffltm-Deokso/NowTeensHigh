import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { Mascot } from "@/components/Mascot";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";

export default async function HomePage() {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  if (await getCurrentStudent()) redirect("/profile");

  return (
    <main className="page">
      <header className="hero">
        <p className="hero-sub">나우틴즈</p>
        <h1>나 알기 너 알기</h1>
        <div className="fan" aria-hidden="true">
          <div className="mbti">
            <Mascot type="mbti" code="ENFP" />
          </div>
          <div className="disc">
            <Mascot type="disc" code="DC" />
          </div>
          <div className="enneagram">
            <Mascot type="enneagram" code="9w1" />
          </div>
        </div>
        <p>나는 어떤 사람일까? 내 친구는 어떤 사람일까?</p>
        <p className="purpose">유형으로 나누려는 게 아니라, 서로 이해하고 하나로 연합하려고 해요.</p>
      </header>
      <LoginForm />
    </main>
  );
}

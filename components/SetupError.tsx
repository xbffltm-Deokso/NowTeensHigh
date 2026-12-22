import { Mascot } from "@/components/Mascot";

const HELP = {
  DATABASE_URL: "Neon 콘솔에서 복사한 Postgres 연결 문자열을 넣어 주세요.",
  ADMIN_PASSWORD: "관리자 페이지에 들어올 때 쓸 비밀번호를 정해 넣어 주세요.",
};

export function SetupError({ name }: { name: keyof typeof HELP }) {
  return (
    <main className="page">
      <section className="card center">
        <Mascot type="disc" code="S" />
        <h1>설정이 필요해요</h1>
        <p>
          환경변수 <code>{name}</code>이(가) 없어서 화면을 열 수 없어요.
        </p>
        <p className="muted">
          {HELP[name]} 로컬에서는 <code>.env.local</code> 파일에, Vercel에서는 Settings → Environment Variables에
          추가한 뒤 다시 실행하거나 재배포하면 됩니다.
        </p>
      </section>
    </main>
  );
}

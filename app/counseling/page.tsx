import Link from "next/link";
import { redirect } from "next/navigation";
import { CounselingForm } from "@/components/CounselingForm";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { COUNSELOR } from "@/lib/counseling";
import { hasDatabaseUrl, listOwnCounselingPosts } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata = { title: "고민상담 | 나 알기 너 알기" };

export default async function CounselingPage() {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");
  const posts = await listOwnCounselingPosts(student.id);

  return (
    <main className="page">
      <header className="topbar">
        <h1>💌 고민상담</h1>
        <Link className="button small ghost" href="/profile">
          내 프로필
        </Link>
      </header>
      <p>{COUNSELOR}께 고민을 나눠 주세요. 답글은 이 화면에서 나만 볼 수 있어요.</p>
      <CounselingForm />

      <h2>내가 쓴 글</h2>
      {posts.length === 0 && <p className="card center">아직 쓴 글이 없어요.</p>}
      {posts.map((post) => (
        <article key={post.id} className="card">
          <p className="muted">
            {formatDate(post.created_at)} · {post.anonymous ? "익명" : "이름 공개"}
          </p>
          <p className="post-text">{post.content}</p>
          {post.reply && post.replied_at && (
            <div className="reply">
              <strong>{COUNSELOR}의 답글</strong>
              <p className="post-text">{post.reply}</p>
              <p className="muted">{formatDate(post.replied_at)}</p>
            </div>
          )}
        </article>
      ))}
    </main>
  );
}

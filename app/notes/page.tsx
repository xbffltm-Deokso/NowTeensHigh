import Link from "next/link";
import { redirect } from "next/navigation";
import { NoteForm } from "@/components/NoteForm";
import { NoteGuide } from "@/components/NoteGuide";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl, listOwnNoteThreads } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { NOTE_BLOCKED, NOTE_FRIEND, NOTE_QUIET_DAYS } from "@/lib/notes";

export const metadata = { title: "익명 쪽지 | 나 알기 너 알기" };

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ ended?: string }> }) {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");
  if (student.role !== "student") redirect("/profile");
  const threads = await listOwnNoteThreads(student.id);

  const { ended } = await searchParams;

  return (
    <main className="page">
      <header className="topbar">
        <h1>익명 쪽지</h1>
        <Link className="button small ghost" href="/profile">
          내 프로필
        </Link>
      </header>
      {ended && (
        <p className="notice" role="status">
          그 대화는 끝났어요.
        </p>
      )}
      <p>쪽지를 쓰면 친구 한 명에게 무작위로 전해져요. 그 뒤로는 그 친구와 대화를 이어 가요. {NOTE_QUIET_DAYS}일 동안 새 쪽지가
        없으면 대화는 목록에서 사라져요.</p>
      <NoteGuide />
      {student.notes_blocked ? (
        <p className="error" role="status">
          {NOTE_BLOCKED}
        </p>
      ) : (
        <NoteForm />
      )}

      <h2>나의 대화</h2>
      {threads.length === 0 && <p className="card center">아직 대화가 없어요. 첫 쪽지를 보내 보세요.</p>}
      {threads.map((t) => (
        <Link key={t.id} href={`/notes/${t.id}`} prefetch={false} className="card note-link">
          <span>
            <strong>{NOTE_FRIEND}</strong> {t.unread > 0 && <span className="badge easy">새 쪽지 {t.unread}</span>}
          </span>
          <span className="note-preview">
            {t.mine ? "나: " : ""}
            {t.content}
          </span>
          <span className="muted">{formatDateTime(t.created_at)}</span>
        </Link>
      ))}
    </main>
  );
}

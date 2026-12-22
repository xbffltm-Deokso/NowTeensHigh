import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EndNoteButton } from "@/components/EndNoteButton";
import { NoteBubble } from "@/components/NoteBubble";
import { NoteForm } from "@/components/NoteForm";
import { NoteGuide } from "@/components/NoteGuide";
import { SetupError } from "@/components/SetupError";
import { getCurrentStudent } from "@/lib/auth";
import { hasDatabaseUrl, openNoteThread } from "@/lib/db";
import { NOTE_BLOCKED, NOTE_FRIEND, isThreadId } from "@/lib/notes";

export const metadata = { title: "익명 쪽지 | 나 알기 너 알기" };

export default async function NoteThreadPage({ params }: { params: Promise<{ id: string }> }) {
  if (!hasDatabaseUrl()) return <SetupError name="DATABASE_URL" />;
  const student = await getCurrentStudent();
  if (!student) redirect("/");
  const { id } = await params;
  if (!isThreadId(id)) notFound();
  const messages = await openNoteThread(id, student.id);
  // 상대가 그만둔 대화면 목록으로 간다.
  if (!messages) redirect("/notes?ended=1");

  return (
    <main className="page">
      <header className="topbar">
        <h1>{NOTE_FRIEND}</h1>
        <Link className="button small ghost" href="/notes">
          대화 목록
        </Link>
      </header>
      <NoteGuide />
      <ol className="note-thread" aria-live="polite">
        {messages.map((m, i) => (
          <NoteBubble key={i} note={m} who={m.mine ? "나" : NOTE_FRIEND} right={m.mine} />
        ))}
      </ol>
      {student.notes_blocked ? (
        <p className="error" role="status">
          {NOTE_BLOCKED}
        </p>
      ) : (
        <NoteForm threadId={id} />
      )}
      <EndNoteButton threadId={id} />
    </main>
  );
}

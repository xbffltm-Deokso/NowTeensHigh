import { formatDateTime } from "@/lib/format";

/** 쪽지 한 통. 학생 대화와 관리자 화면에서 함께 쓴다. */
export function NoteBubble({
  note,
  who,
  right,
}: {
  note: { content: string; created_at: Date };
  who: string;
  right: boolean;
}) {
  return (
    <li className={right ? "mine" : undefined}>
      <p className="post-text">{note.content}</p>
      <span>
        {who} · {formatDateTime(note.created_at)}
      </span>
    </li>
  );
}

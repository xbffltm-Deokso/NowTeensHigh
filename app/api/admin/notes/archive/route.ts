import type { NextRequest } from "next/server";
import { verifyApiToken } from "@/lib/auth";
import { deleteQuietThreads, listQuietNotes, type AdminNote } from "@/lib/db";

const noStore = { "Cache-Control": "no-store" };
const denied = () => Response.json({ error: "토큰이 없거나 틀렸습니다." }, { status: 401, headers: noStore });

/** 오래 조용한 대화. 백업하는 쪽(scripts/backup-notes.gs)이 가져가 저장한다. */
export async function GET(request: NextRequest) {
  if (!verifyApiToken(request.headers.get("authorization"))) return denied();
  const threads = new Map<number, AdminNote[]>();
  for (const note of await listQuietNotes()) {
    threads.set(note.thread_id, [...(threads.get(note.thread_id) ?? []), note]);
  }
  return Response.json(
    [...threads].map(([id, notes]) => ({
      id,
      lastId: notes[notes.length - 1].id,
      people: [
        { id: notes[0].starter_id, name: notes[0].starter },
        { id: notes[0].receiver_id, name: notes[0].receiver },
      ],
      messages: notes.map((n) => ({ sender: n.sender, content: n.content, createdAt: n.created_at })),
    })),
    { headers: noStore },
  );
}

/** 저장을 마친 대화를 지운다. 본문은 [{ id, lastId }]. 그사이 새 쪽지가 온 대화는 남긴다. */
export async function POST(request: NextRequest) {
  if (!verifyApiToken(request.headers.get("authorization"))) return denied();
  const body: unknown = await request.json().catch(() => null);
  const isId = (n: unknown) => Number.isInteger(n) && (n as number) > 0 && (n as number) < 2 ** 31;
  if (!Array.isArray(body) || !body.every((t) => isId(t?.id) && isId(t?.lastId))) {
    return Response.json({ error: "[{ id, lastId }] 형식이어야 합니다." }, { status: 400, headers: noStore });
  }
  const deleted = await deleteQuietThreads(body as { id: number; lastId: number }[]);
  return Response.json({ deleted }, { headers: noStore });
}

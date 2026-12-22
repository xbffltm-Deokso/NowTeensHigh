import { verifyApiToken } from "@/lib/auth";
import { listCounselingPosts } from "@/lib/db";

const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** since 뒤에 쓴 상담 글(최신순). since가 없으면 전체. */
export async function GET(request: Request) {
  if (!verifyApiToken(request.headers.get("authorization"))) return json({ error: "unauthorized" }, 401);

  // 인코딩하지 않은 +09:00의 +는 공백으로 들어오므로 되돌린다.
  const raw = new URL(request.url).searchParams.get("since")?.replace(" ", "+");
  let since: Date | null = null;
  if (raw !== undefined) {
    since = new Date(raw);
    if (!ISO.test(raw) || Number.isNaN(since.getTime())) {
      return json({ error: "since must be ISO 8601 with a time zone, e.g. 2027-01-03T00:00:00Z" }, 400);
    }
  }

  const posts = await listCounselingPosts(since);
  return json(
    posts.map((post) => ({
      id: post.id,
      anonymous: post.anonymous,
      ...(post.anonymous ? {} : { name: post.name }),
      content: post.content,
      createdAt: post.created_at,
    })),
  );
}

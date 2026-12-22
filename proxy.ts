import { NextResponse, type NextRequest } from "next/server";

/**
 * 무분별한 새로고침을 막는다. 페이지를 만들고 DB를 읽기 전에 여기서 끝낸다.
 * 횟수는 서버 메모리에 센다. 서버가 여러 대로 늘면 대마다 따로 세지만, DB에 부담을 주지 않는다.
 */
const WINDOW = 60_000;
const PER_PERSON = 30;
/** 교회 와이파이처럼 여럿이 한 주소를 쓰는 경우를 생각해 넉넉히 둔다. */
const PER_ADDRESS = 600;

const hits = new Map<string, { count: number; resetAt: number }>();

/** 이번 요청을 세고, 한도를 넘었으면 몇 초 뒤에 풀리는지 돌려준다. */
function overLimit(key: string, max: number, now: number): number {
  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW });
    return 0;
  }
  hit.count += 1;
  return hit.count > max ? Math.ceil((hit.resetAt - now) / 1000) : 0;
}

export function proxy(request: NextRequest) {
  // 폼 제출은 새로고침이 아니다.
  if (request.method !== "GET") return NextResponse.next();

  const now = Date.now();
  if (hits.size > 5000) for (const [key, hit] of hits) if (hit.resetAt <= now) hits.delete(key);

  const address = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const session = request.cookies.get("nt_session")?.value ?? request.cookies.get("nt_admin")?.value;
  const wait = Math.max(
    overLimit(`address:${address}`, PER_ADDRESS, now),
    session ? overLimit(`person:${session}`, PER_PERSON, now) : 0,
  );
  if (!wait) return NextResponse.next();

  // 안내 없이 하얀 화면만 보내고, 풀릴 때가 되면 브라우저가 스스로 다시 연다. 서버는 기다리지 않는다.
  return new NextResponse(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta http-equiv="refresh" content="${wait}"><title>나우틴즈</title><body style="background:#fff">`,
    {
      status: 429,
      headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": String(wait), "Cache-Control": "no-store" },
    },
  );
}

export const config = {
  matcher: [
    {
      // API는 토큰으로 지키고, 정적 파일은 서버를 쓰지 않는다.
      source: "/((?!api/|_next/|.*\\.[a-z0-9]+$).*)",
      // 링크를 미리 읽는 요청은 세지 않는다. 이 헤더는 proxy 안에서는 보이지 않아 여기서 거른다.
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};

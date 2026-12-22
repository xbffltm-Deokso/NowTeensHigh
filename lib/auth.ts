import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import type { Gender } from "./gender";
import type { Role } from "./roles";

const STUDENT_COOKIE = "nt_session";
const ADMIN_COOKIE = "nt_admin";
const STUDENT_MAX_AGE = 60 * 60 * 24 * 14; // 14일
const ADMIN_MAX_AGE = 60 * 60 * 12; // 12시간

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/* ---------- 비밀번호 ---------- */

function derive(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, 64, { N: 16384, r: 8, p: 1 }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await derive(pin, salt)).toString("hex")}`;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await derive(pin, Buffer.from(salt, "hex"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function verifyAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected) && timingSafeEqual(sha256(input), sha256(expected!));
}

/** Authorization: Bearer <ADMIN_API_TOKEN>. 환경변수가 없으면 항상 거절한다. */
export function verifyApiToken(authorization: string | null): boolean {
  const expected = process.env.ADMIN_API_TOKEN;
  const token = authorization?.match(/^Bearer +(.+)$/i)?.[1];
  if (!expected || !token) return false;
  return timingSafeEqual(sha256(token), sha256(expected));
}

/* ---------- 시도 제한: 5회 실패 시 10분 잠금 ---------- */

/**
 * 비밀번호를 확인하기 "전에" 시도 1회를 먼저 기록한다.
 * 동시에 여러 요청을 보내도 5번을 넘겨 시도할 수 없다.
 * 성공하면 clearAttempts로 지운다.
 */
export async function takeAttempt(key: string): Promise<{ allowed: boolean; remaining: number }> {
  const sql = await db();
  const rows = await sql`
    INSERT INTO login_attempts AS a (key, fail_count) VALUES (${key}, 1)
    ON CONFLICT (key) DO UPDATE SET
      fail_count = CASE WHEN a.locked_until IS NULL THEN a.fail_count + 1 ELSE 1 END,
      locked_until = CASE
        WHEN a.locked_until IS NULL AND a.fail_count + 1 >= 5 THEN now() + interval '10 minutes'
        ELSE NULL END
      WHERE a.locked_until IS NULL OR a.locked_until <= now()
    RETURNING fail_count`;
  if (rows.length === 0) return { allowed: false, remaining: 0 };
  return { allowed: true, remaining: Math.max(0, 5 - Number(rows[0].fail_count)) };
}

export async function clearAttempts(key: string): Promise<void> {
  const sql = await db();
  await sql`DELETE FROM login_attempts WHERE key = ${key}`;
}

/* ---------- 세션 ---------- */

// 쿠키에는 무작위 토큰, DB에는 그 해시만 둔다.
const studentTokenHash = (token: string) => sha256(`student:${token}`).toString("hex");
// ADMIN_PASSWORD를 섞어, 비밀번호를 바꾸면 기존 관리자 세션도 무효가 된다.
const adminTokenHash = (token: string) =>
  sha256(`admin:${process.env.ADMIN_PASSWORD}:${token}`).toString("hex");

async function setCookie(name: string, token: string, maxAge: number) {
  (await cookies()).set(name, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function startStudentSession(studentId: number): Promise<void> {
  const sql = await db();
  const token = randomBytes(32).toString("base64url");
  await sql.transaction([
    sql`DELETE FROM sessions WHERE expires_at < now()`,
    sql`INSERT INTO sessions (token_hash, role, student_id, expires_at)
        VALUES (${studentTokenHash(token)}, 'student', ${studentId}, now() + interval '14 days')`,
  ]);
  await setCookie(STUDENT_COOKIE, token, STUDENT_MAX_AGE);
}

export async function startAdminSession(): Promise<void> {
  const sql = await db();
  const token = randomBytes(32).toString("base64url");
  await sql`INSERT INTO sessions (token_hash, role, expires_at)
            VALUES (${adminTokenHash(token)}, 'admin', now() + interval '12 hours')`;
  await setCookie(ADMIN_COOKIE, token, ADMIN_MAX_AGE);
}

export interface CurrentStudent {
  id: number;
  name: string;
  birthdate: string;
  role: Role;
  gender: Gender | null;
  notes_blocked: boolean;
}

export const getCurrentStudent = cache(async (): Promise<CurrentStudent | null> => {
  const token = (await cookies()).get(STUDENT_COOKIE)?.value;
  if (!token) return null;
  const sql = await db();
  const rows = await sql`
    SELECT st.id, st.name, st.birthdate::text AS birthdate, st.role, st.gender, st.notes_blocked
    FROM sessions s JOIN students st ON st.id = s.student_id
    WHERE s.token_hash = ${studentTokenHash(token)} AND s.role = 'student' AND s.expires_at > now()`;
  return (rows[0] as CurrentStudent | undefined) ?? null;
});

export async function isAdmin(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD) return false;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const sql = await db();
  const rows = await sql`
    SELECT 1 FROM sessions
    WHERE token_hash = ${adminTokenHash(token)} AND role = 'admin' AND expires_at > now()`;
  return rows.length > 0;
}

async function endSession(cookieName: string, hash: (token: string) => string) {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) {
    const sql = await db();
    await sql`DELETE FROM sessions WHERE token_hash = ${hash(token)}`;
  }
  jar.delete(cookieName);
}

export const endStudentSession = () => endSession(STUDENT_COOKIE, studentTokenHash);
export const endAdminSession = () => endSession(ADMIN_COOKIE, adminTokenHash);

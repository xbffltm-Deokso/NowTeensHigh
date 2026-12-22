import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "나우틴즈 나 알기 너 알기",
  description: "나우틴즈 고등부 1월 튜토리얼 성격검사",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff8ec",
};

// 모든 화면이 로그인 상태와 환경변수에 따라 달라지므로 요청할 때마다 그린다.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

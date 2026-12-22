import type { Metadata, Viewport } from "next";
import { Black_Han_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

// 한글 글꼴은 조각이 많아 미리 받지 않고, 화면에 나온 글자만 받는다.
const display = Black_Han_Sans({ weight: "400", preload: false, variable: "--font-display" });

export const metadata: Metadata = {
  title: "나우틴즈 나 알기 너 알기",
  description: "나우틴즈 고등부 1월 튜토리얼 성격검사",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#a5d5ff",
};

// 모든 화면이 로그인 상태와 환경변수에 따라 달라지므로 요청할 때마다 그린다.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={display.variable}>
      <body>{children}</body>
    </html>
  );
}

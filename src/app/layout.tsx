import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { DraftProvider } from "@/components/draft";
import { Icon } from "@/components/icon";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "행사 바코드", template: "%s · 행사 바코드" },
  description: "편의점 행사상품 번호를 확인하는 업무용 바코드 도구",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="topbar">
          <div className="shell header-inner">
            <Link href="/" className="brand"><span className="brand-mark"><Icon name="scan" /></span>행사 바코드</Link>
            <Link href="/history" className="header-link"><Icon name="list" /> 목록</Link>
          </div>
        </header>
        <main className="shell">
          <DraftProvider>{children}</DraftProvider>
        </main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "枠取りさん",
  description: "メンバーの予定・モチベーションから練習参加人数を予測し、当日の登録状況で補正するツール",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <Providers>
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
              <Link href="/" className="text-lg font-bold text-indigo-600">
                🏸 枠取りさん
              </Link>
              <nav className="flex gap-2 text-sm">
                <Link href="/member" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                  メンバー入力
                </Link>
                <Link href="/admin" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                  運営：予測画面
                </Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-3xl px-4 py-6 pb-16">{children}</main>
        </Providers>
      </body>
    </html>
  );
}

import Link from "next/link";

export default function HomePage() {
  return (
    <section className="py-10 text-center">
      <h1 className="mb-2 text-2xl font-bold">🏸 枠取りさん</h1>
      <p className="mb-8 text-slate-500">
        メンバーの予定・モチベーションから練習参加人数を予測し、当日の登録状況で補正するツール
      </p>
      <div className="grid gap-4 text-left sm:grid-cols-2">
        <Link
          href="/member"
          className="block rounded-xl border border-slate-200 bg-white p-6 transition hover:border-indigo-400 hover:shadow-md"
        >
          <div className="mb-2 text-3xl">📅</div>
          <div className="mb-1 text-lg font-bold">メンバー向け</div>
          <p className="text-sm text-slate-500">月初にGoogleカレンダー連携とモチベーションを入力します。</p>
        </Link>
        <Link
          href="/admin"
          className="block rounded-xl border border-slate-200 bg-white p-6 transition hover:border-indigo-400 hover:shadow-md"
        >
          <div className="mb-2 text-3xl">📊</div>
          <div className="mb-1 text-lg font-bold">運営担当者向け</div>
          <p className="text-sm text-slate-500">コマごとの予測人数を確認し、登録人数で補正します。</p>
        </Link>
      </div>
    </section>
  );
}

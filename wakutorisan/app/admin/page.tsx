"use client";

import { useMemo, useState } from "react";
import { SLOTS, CAP, DEFAULT_RELIABILITY } from "@/lib/mockData";
import { computeInitialForecast, computeCorrectedForecast } from "@/lib/forecast";
import { isChouseisanUrl } from "@/lib/chouseisanMock";
import { useAppData } from "../providers";

export default function AdminPage() {
  const { members, responses, registrations, setRegistration, reliabilities, setReliability, chouseisanRef, loadChouseisanMock } =
    useAppData();

  const [selectedSlotId, setSelectedSlotId] = useState(SLOTS[0]?.id ?? "");
  const [chouseisanUrlInput, setChouseisanUrlInput] = useState("");
  const [chouseisanError, setChouseisanError] = useState<string | null>(null);
  const [chouseisanLoading, setChouseisanLoading] = useState(false);

  const [registeredInput, setRegisteredInput] = useState("");
  const [showCorrected, setShowCorrected] = useState(false);
  const [correctedNotice, setCorrectedNotice] = useState<string | null>(null);

  const selectedSlot = SLOTS.find((s) => s.id === selectedSlotId) ?? null;
  const isEmptyMonth = responses.length === 0;

  const initial = useMemo(() => {
    if (!selectedSlot || isEmptyMonth) return null;
    return computeInitialForecast(selectedSlot.id, responses, reliabilities);
  }, [selectedSlot, responses, reliabilities, isEmptyMonth]);

  const chouseisanMatch = useMemo(() => {
    if (!chouseisanRef || !selectedSlot) return null;
    return chouseisanRef.options.find((o) => o.slotId === selectedSlot.id) ?? null;
  }, [chouseisanRef, selectedSlot]);

  const savedRegistered = selectedSlot ? registrations[selectedSlot.id] : undefined;

  function handleSlotChange(slotId: string) {
    setSelectedSlotId(slotId);
    setShowCorrected(false);
    setCorrectedNotice(null);
    const saved = registrations[slotId];
    setRegisteredInput(saved !== undefined ? String(saved) : "");
  }

  function handleLoadChouseisan() {
    setChouseisanError(null);
    const url = chouseisanUrlInput.trim();
    if (!url) {
      setChouseisanError("URLを入力してください。");
      return;
    }
    if (!isChouseisanUrl(url)) {
      setChouseisanError("調整さん（chouseisan.com）のURLを入力してください。");
      return;
    }
    setChouseisanLoading(true);
    // モック読み込み（Phase1のため実際の外部送信は行わない）
    window.setTimeout(() => {
      loadChouseisanMock(url);
      setChouseisanLoading(false);
    }, 500);
  }

  function handleUseChouseisanCount(count: number) {
    setRegisteredInput(String(count));
  }

  function handleCorrect() {
    if (!selectedSlot) return;
    setCorrectedNotice(null);
    if (registeredInput.trim() === "") {
      setShowCorrected(false);
      setCorrectedNotice("現在の登録人数が未入力のため、補正せず初期予測のみ表示します。");
      return;
    }
    const n = Number(registeredInput);
    if (!Number.isInteger(n) || n < 0) {
      setShowCorrected(false);
      setCorrectedNotice("現在の登録人数は0以上の整数で入力してください。");
      return;
    }
    setRegistration(selectedSlot.id, n);
    setShowCorrected(true);
  }

  const corrected =
    showCorrected && selectedSlot ? computeCorrectedForecast(initial?.forecast ?? 0, savedRegistered ?? 0) : null;

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold">📊 練習参加人数予測</h1>
      <p className="mb-6 text-sm text-slate-500">
        対象コマを選び、調整さんの現在の登録人数で補正して確認します。（上限 {CAP} 人・モック版）
      </p>

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold">対象コマ</label>
        <select
          value={selectedSlotId}
          onChange={(e) => handleSlotChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {SLOTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.dateLabel}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold">メンバーの信頼度（0〜1）</label>
        <p className="mb-2 text-xs text-slate-400">
          初期予測人数の計算に使う個人の信頼度です。運営の感覚で調整してください（初期値 {DEFAULT_RELIABILITY}）。
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {members.map((name) => (
            <div key={name} className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-2 py-1.5 text-sm">
              <span>{name}</span>
              <input
                type="number"
                min={0}
                max={1}
                step={0.1}
                value={reliabilities[name] ?? ""}
                onChange={(e) => setReliability(name, Number(e.target.value))}
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold">調整さんのURL（現在の登録人数の参照元）</label>
        <p className="mb-2 text-xs text-slate-400">
          調整さんの回答ページのURLを貼り付けて読み込むと、参照元として記録されます。
          （モック版：実際の外部送信は行わず、ダミーの人数を返します）
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            value={chouseisanUrlInput}
            onChange={(e) => setChouseisanUrlInput(e.target.value)}
            placeholder="https://chouseisan.com/s?h=..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="button"
            onClick={handleLoadChouseisan}
            disabled={chouseisanLoading}
            className="whitespace-nowrap rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
          >
            {chouseisanLoading ? "読み込み中..." : "読み込む"}
          </button>
        </div>

        {chouseisanError && (
          <div className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            ⚠️ {chouseisanError}
          </div>
        )}
        {chouseisanRef && !chouseisanError && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <div>
              ✅ 参照元：<span className="font-semibold">{chouseisanRef.title}</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              読み込み：{chouseisanRef.fetchedAtLabel} ／ 候補日時：{chouseisanRef.options.length} 件（モック）
            </div>
          </div>
        )}
      </div>

      {isEmptyMonth ? (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          ⚠️ 今月はまだ誰も月初アンケートに回答していません。初期予測は表示できないため、調整さんの現在の登録人数のみ表示します。
        </div>
      ) : (
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-1 text-sm text-slate-500">初期予測人数（空いている率D・信頼度・モチベーションの合計値）</div>
          <div className="text-4xl font-extrabold text-indigo-600">
            {initial?.forecast} <span className="text-base font-normal text-slate-400">人</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            回答済みメンバー {responses.length} 人中 {initial?.consideredMembers} 人（カレンダー連携・モチベーション回答済み）を集計（合計スコア{" "}
            {initial?.rawScore}）
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold">現在の登録人数（調整さん）</label>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            value={registeredInput}
            onChange={(e) => setRegisteredInput(e.target.value)}
            placeholder="人数"
            className="w-32 rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="button"
            onClick={handleCorrect}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            {isEmptyMonth ? "反映する" : "補正して予測"}
          </button>
        </div>
        {!isEmptyMonth && <p className="mt-1 text-xs text-slate-400">未入力の場合は補正せず、初期予測のみを表示します。</p>}

        {chouseisanMatch && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-700">
            <span>
              調整さん「{chouseisanMatch.label}」の○回答：<span className="font-semibold">{chouseisanMatch.yesCount}人</span>
              （モック・参考値）
            </span>
            <button
              type="button"
              onClick={() => handleUseChouseisanCount(chouseisanMatch.yesCount)}
              className="font-semibold text-indigo-600 underline"
            >
              この人数を使う
            </button>
          </div>
        )}

        <div className="mt-5">
          {correctedNotice && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
              {correctedNotice}
            </div>
          )}
          {corrected && (
            <div className={`rounded-lg border p-4 ${corrected.overCap ? "border-red-300 bg-red-50" : "border-emerald-300 bg-emerald-50"}`}>
              <div className="mb-1 text-sm text-slate-500">{isEmptyMonth ? "現在の登録人数" : "補正後の予測人数"}</div>
              <div className={`text-3xl font-extrabold ${corrected.overCap ? "text-red-600" : "text-emerald-600"}`}>
                {corrected.correctedForecast} <span className="text-base font-normal text-slate-400">/ 上限 {corrected.cap} 人</span>
              </div>
              {corrected.overCap ? (
                <div className="mt-2 text-sm font-semibold text-red-700">
                  🚨 上限を {corrected.diff} 人超える見込みです。外部練習場の確保を検討してください。
                </div>
              ) : (
                <div className="mt-2 text-sm font-semibold text-emerald-700">✅ 上限内におさまる見込みです。</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

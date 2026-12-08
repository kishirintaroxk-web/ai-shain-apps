"use client";

import { useState } from "react";
import { SLOTS } from "@/lib/mockData";
import { useAppData } from "../providers";

type NameMode = "select" | "new";

export default function MemberPage() {
  const { members, registerMember, upsertResponse } = useAppData();

  const [nameMode, setNameMode] = useState<NameMode>("select");
  const [selectedName, setSelectedName] = useState<string>("");
  const [newName, setNewName] = useState("");
  const [registerNotice, setRegisterNotice] = useState<string | null>(null);

  const [connecting, setConnecting] = useState(false);
  const [calendarConnected, setCalendarConnected] = useState(false);
  // slotId -> その日の8:00〜20:00のうち予定で埋まっている時間（0〜12）
  const [busyHoursBySlot, setBusyHoursBySlot] = useState<Record<string, number>>({});
  const [motivation, setMotivation] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const effectiveName = nameMode === "select" ? selectedName : newName.trim();

  function handleRegisterNewMember() {
    const trimmed = newName.trim();
    if (!trimmed) {
      setRegisterNotice("お名前を入力してから登録してください。");
      return;
    }
    if (members.includes(trimmed)) {
      setRegisterNotice("同じ名前が既に登録されています。一覧から選択してください。");
      setNameMode("select");
      setSelectedName(trimmed);
      return;
    }
    registerMember(trimmed);
    setSelectedName(trimmed);
    setNameMode("select");
    setNewName("");
    setRegisterNotice(`✅「${trimmed}」を参加者として登録しました。`);
  }

  function handleConnectCalendar() {
    setConnecting(true);
    // ダミーの空き状況を生成（本実装ではGoogleカレンダーAPIから取得する想定）
    // 8:00〜20:00の12時間のうち、予定で埋まっている時間を0〜12でランダムに生成する
    window.setTimeout(() => {
      const generated: Record<string, number> = {};
      SLOTS.forEach((slot) => {
        generated[slot.id] = Math.floor(Math.random() * 13);
      });
      setBusyHoursBySlot(generated);
      setCalendarConnected(true);
      setConnecting(false);
    }, 700);
  }

  // チェックボックスは「その日はだいたい空いている（埋まっている時間が6時間未満）」を表す簡易表示。
  // 手動でオン/オフした場合は、全く予定なし(0時間)／終日埋まっている(12時間)として扱う。
  function toggleSlot(slotId: string) {
    setBusyHoursBySlot((prev) => {
      const isMostlyFree = (prev[slotId] ?? 12) < 6;
      return { ...prev, [slotId]: isMostlyFree ? 12 : 0 };
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!effectiveName) {
      setError("お名前を選択するか、新しいメンバーとして登録してください。");
      return;
    }
    if (!calendarConnected) {
      setError("Googleカレンダー連携が完了していません。「Googleカレンダーと連携する」ボタンを押してください。");
      return;
    }
    if (motivation === null) {
      setError("モチベーションを1〜5段階で選択してください。");
      return;
    }

    registerMember(effectiveName);
    upsertResponse({
      name: effectiveName,
      calendarConnected: true,
      motivation,
      busyHoursBySlot,
    });

    setSuccess(true);
    setCalendarConnected(false);
    setBusyHoursBySlot({});
    setMotivation(null);
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold">📅 月初アンケート</h1>
      <p className="mb-6 text-sm text-slate-500">
        Googleカレンダーの連携とモチベーション入力をお願いします。（モック版：データはこのブラウザ内にのみ保存されます）
      </p>

      {success && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          ✅ 送信しました。ありがとうございます！
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">⚠️ {error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <label className="mb-2 block text-sm font-semibold">① お名前（参加者登録）</label>

          <div className="mb-2 flex gap-2 text-sm">
            <button
              type="button"
              onClick={() => setNameMode("select")}
              className={`rounded-md px-3 py-1.5 font-semibold ${
                nameMode === "select" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              登録済みから選ぶ
            </button>
            <button
              type="button"
              onClick={() => setNameMode("new")}
              className={`rounded-md px-3 py-1.5 font-semibold ${
                nameMode === "new" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              ＋ 新しいメンバーを登録
            </button>
          </div>

          {nameMode === "select" ? (
            <select
              value={selectedName}
              onChange={(e) => setSelectedName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="">選択してください</option>
              {members.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例：山田太郎"
                autoComplete="off"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <button
                type="button"
                onClick={handleRegisterNewMember}
                className="whitespace-nowrap rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                登録する
              </button>
            </div>
          )}

          {registerNotice && <p className="mt-2 text-xs text-indigo-600">{registerNotice}</p>}
          <p className="mt-1 text-xs text-slate-400">
            初めて参加する人は「＋ 新しいメンバーを登録」から名前を登録してください。登録済みの名前は次回から一覧に表示されます。
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">② Googleカレンダー連携</label>
          <p className="mb-2 text-xs text-slate-400">※ 本実装は今後対応予定。現在はダミーデータで動作確認できます。</p>
          <button
            type="button"
            onClick={handleConnectCalendar}
            disabled={connecting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {calendarConnected ? "再連携する" : "Googleカレンダーと連携する"}
          </button>
          <span
            className={`ml-3 text-sm ${
              calendarConnected ? "font-semibold text-emerald-600" : connecting ? "text-amber-500" : "text-slate-400"
            }`}
          >
            {calendarConnected ? "✅ 連携完了" : connecting ? "連携中..." : "未連携"}
          </span>

          {calendarConnected && (
            <div className="mt-4">
              <p className="mb-2 text-xs text-slate-500">
                今月の練習コマの空き状況（連携結果をもとに自動入力。必要に応じて修正してください）
              </p>
              <div className="grid gap-1.5 text-sm sm:grid-cols-2">
                {SLOTS.map((slot) => (
                  <label
                    key={slot.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-2 py-1.5 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={(busyHoursBySlot[slot.id] ?? 12) < 6}
                      onChange={() => toggleSlot(slot.id)}
                    />
                    <span>{slot.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">③ 今月のモチベーション</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                type="button"
                key={i}
                onClick={() => setMotivation(i)}
                className={`flex-1 rounded-lg border py-3 text-center text-sm font-semibold transition ${
                  motivation === i
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between px-1 text-xs text-slate-400">
            <span>低い</span>
            <span>高い</span>
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-slate-900 py-3 font-semibold text-white transition hover:bg-slate-700"
        >
          送信する
        </button>
      </form>
    </div>
  );
}

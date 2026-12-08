"use client";

// 枠取りさん: アプリ全体で共有するモック状態（Phase1のため、すべてブラウザのメモリ内のみ。
// リロードすると初期のダミーデータに戻る。バックエンド・永続化は使わない）
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_RELIABILITY, SEED_RESPONSES, type MemberResponse } from "@/lib/mockData";
import { mockLoadChouseisan, type ChouseisanMockOption } from "@/lib/chouseisanMock";

export type ChouseisanReference = {
  url: string;
  title: string;
  options: ChouseisanMockOption[];
  fetchedAtLabel: string;
};

type AppData = {
  members: string[];
  registerMember: (name: string) => void;
  responses: MemberResponse[];
  upsertResponse: (response: MemberResponse) => void;
  registrations: Record<string, number>;
  setRegistration: (slotId: string, count: number) => void;
  reliabilities: Record<string, number>;
  setReliability: (name: string, value: number) => void;
  chouseisanRef: ChouseisanReference | null;
  loadChouseisanMock: (url: string) => void;
};

const AppDataContext = createContext<AppData | null>(null);

export function Providers({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<string[]>(() => SEED_RESPONSES.map((r) => r.name));
  const [responses, setResponses] = useState<MemberResponse[]>(SEED_RESPONSES);
  const [registrations, setRegistrations] = useState<Record<string, number>>({});
  const [reliabilities, setReliabilities] = useState<Record<string, number>>(() =>
    Object.fromEntries(SEED_RESPONSES.map((r) => [r.name, DEFAULT_RELIABILITY])),
  );
  const [chouseisanRef, setChouseisanRef] = useState<ChouseisanReference | null>(null);

  const registerMember = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setMembers((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setReliabilities((prev) => (trimmed in prev ? prev : { ...prev, [trimmed]: DEFAULT_RELIABILITY }));
  };

  const setReliability = (name: string, value: number) => {
    const clamped = Math.min(1, Math.max(0, value));
    setReliabilities((prev) => ({ ...prev, [name]: clamped }));
  };

  const upsertResponse = (response: MemberResponse) => {
    setResponses((prev) => {
      const idx = prev.findIndex((r) => r.name === response.name);
      if (idx === -1) return [...prev, response];
      const next = [...prev];
      next[idx] = response;
      return next;
    });
  };

  const setRegistration = (slotId: string, count: number) => {
    setRegistrations((prev) => ({ ...prev, [slotId]: count }));
  };

  const loadChouseisanMock = (url: string) => {
    const result = mockLoadChouseisan(url);
    setChouseisanRef({
      url,
      title: result.title,
      options: result.options,
      fetchedAtLabel: "たった今（モック読み込み）",
    });
  };

  const value = useMemo<AppData>(
    () => ({
      members,
      registerMember,
      responses,
      upsertResponse,
      registrations,
      setRegistration,
      reliabilities,
      setReliability,
      chouseisanRef,
      loadChouseisanMock,
    }),
    [members, responses, registrations, reliabilities, chouseisanRef],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData は Providers の内側でのみ使用できます");
  return ctx;
}

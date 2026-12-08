// 枠取りさん: 予測ロジック（クライアント側の純粋関数。バックエンドは使わない）
import { CAP, DEFAULT_RELIABILITY, type MemberResponse } from "./mockData";

// 「空いている率」D の計算対象時間帯（8:00〜20:00 の12時間）
const WINDOW_HOURS = 12;

// D = (12 - 8:00〜20:00のうち予定で埋まっている時間) / 12 （0〜1にクランプ）
export function computeD(busyHours: number): number {
  const free = (WINDOW_HOURS - busyHours) / WINDOW_HOURS;
  return Math.min(1, Math.max(0, free));
}

// モチベーション(1〜5)を 0.5〜1 の範囲に補正する
export function motivationScaled(motivation: number): number {
  return 0.5 + ((motivation - 1) / 4) * 0.5;
}

export type InitialForecast = {
  consideredMembers: number;
  rawScore: number;
  forecast: number;
};

export function computeInitialForecast(
  slotId: string,
  responses: MemberResponse[],
  reliabilities: Record<string, number>,
): InitialForecast {
  let considered = 0;
  let totalWeight = 0;

  for (const r of responses) {
    if (!r.calendarConnected) continue;
    if (r.motivation === null) continue;

    const busyHours = r.busyHoursBySlot[slotId] ?? WINDOW_HOURS;
    const d = computeD(busyHours);
    const reliability = reliabilities[r.name] ?? DEFAULT_RELIABILITY;
    const mScaled = motivationScaled(r.motivation);

    // 1人あたりの参加確度 = D・信頼度・モチベーション（0.5〜1）の積（各項が0〜1のため、積も0〜1に収まる）
    const weight = d * reliability * mScaled;

    considered += 1;
    totalWeight += weight;
  }

  return {
    consideredMembers: considered,
    rawScore: Math.round(totalWeight * 100) / 100,
    forecast: Math.round(totalWeight),
  };
}

export type CorrectedForecast = {
  currentRegistered: number;
  correctedForecast: number;
  cap: number;
  overCap: boolean;
  diff: number;
};

// 補正後予測 = 初期予測と現在登録人数のうち大きい方（シンプルな式）
export function computeCorrectedForecast(initialForecast: number, currentRegistered: number): CorrectedForecast {
  const corrected = Math.max(initialForecast, currentRegistered);
  return {
    currentRegistered,
    correctedForecast: corrected,
    cap: CAP,
    overCap: corrected > CAP,
    diff: corrected - CAP,
  };
}

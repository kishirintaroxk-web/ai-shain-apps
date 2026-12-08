// 枠取りさん: 調整さん読み込みのモック
//
// 開発フェーズ1のガードレールにより、外部サービス（chouseisan.com）への
// 実際のリクエストは行わない。ここでは「読み込んだつもり」のダミーデータを返す。
import { SLOTS } from "./mockData";

export function isChouseisanUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.endsWith("chouseisan.com");
  } catch {
    return false;
  }
}

export type ChouseisanMockOption = {
  slotId: string;
  label: string;
  yesCount: number;
};

export type ChouseisanMockResult = {
  title: string;
  options: ChouseisanMockOption[];
};

// URLの文字列から疑似乱数を生成する（同じURLなら毎回同じ結果になるようにするため）
function seededRandom(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  return function next() {
    h = (Math.imul(h, 1664525) + 1013904223) | 0;
    return ((h >>> 0) % 1000) / 1000;
  };
}

// モック: 実際にはfetchしない。ダミーの「○人数」を生成して返す
export function mockLoadChouseisan(url: string): ChouseisanMockResult {
  const rand = seededRandom(url);
  const options: ChouseisanMockOption[] = SLOTS.map((slot) => ({
    slotId: slot.id,
    label: slot.label,
    yesCount: Math.floor(rand() * 18),
  }));
  return {
    title: "（モック）8月の練習日程調整 - 調整さん",
    options,
  };
}

// 枠取りさん: モックデータ（Phase1のため実データ・バックエンドは使わない）

export type Slot = {
  id: string;
  label: string;
  dateLabel: string;
  month: number;
  day: number;
  start: string;
};

export const CAP = 16;

export const SLOTS: Slot[] = [
  { id: "2026-08-04_1900", label: "8/4(火) 19:00-21:00", dateLabel: "8/4(火)", month: 8, day: 4, start: "19:00" },
  { id: "2026-08-06_1900", label: "8/6(木) 19:00-21:00", dateLabel: "8/6(木)", month: 8, day: 6, start: "19:00" },
  { id: "2026-08-08_1300", label: "8/8(土) 13:00-15:00", dateLabel: "8/8(土)", month: 8, day: 8, start: "13:00" },
  { id: "2026-08-11_1900", label: "8/11(火) 19:00-21:00", dateLabel: "8/11(火)", month: 8, day: 11, start: "19:00" },
  { id: "2026-08-13_1900", label: "8/13(木) 19:00-21:00", dateLabel: "8/13(木)", month: 8, day: 13, start: "19:00" },
  { id: "2026-08-15_1300", label: "8/15(土) 13:00-15:00", dateLabel: "8/15(土)", month: 8, day: 15, start: "13:00" },
  { id: "2026-08-18_1900", label: "8/18(火) 19:00-21:00", dateLabel: "8/18(火)", month: 8, day: 18, start: "19:00" },
  { id: "2026-08-20_1900", label: "8/20(木) 19:00-21:00", dateLabel: "8/20(木)", month: 8, day: 20, start: "19:00" },
  { id: "2026-08-22_1300", label: "8/22(土) 13:00-15:00", dateLabel: "8/22(土)", month: 8, day: 22, start: "13:00" },
  { id: "2026-08-25_1900", label: "8/25(火) 19:00-21:00", dateLabel: "8/25(火)", month: 8, day: 25, start: "19:00" },
  { id: "2026-08-27_1900", label: "8/27(木) 19:00-21:00", dateLabel: "8/27(木)", month: 8, day: 27, start: "19:00" },
  { id: "2026-08-29_1300", label: "8/29(土) 13:00-15:00", dateLabel: "8/29(土)", month: 8, day: 29, start: "13:00" },
];

// 個人の信頼度の初期値（運営が画面Bで0〜1に調整できる）
export const DEFAULT_RELIABILITY = 0.8;

export type MemberResponse = {
  name: string;
  calendarConnected: boolean;
  motivation: number | null; // 1〜5
  // slotId -> その日の 8:00〜20:00（12時間）のうち予定で埋まっている時間（0〜12）
  busyHoursBySlot: Record<string, number>;
};

// デモ用のダミー回答（サークルメンバーのモック）
export const SEED_RESPONSES: MemberResponse[] = [
  { name: "山田太郎", calendarConnected: true, motivation: 4, busyHoursBySlot: hours([1, 2, 10, 0, 3, 1, 2, 0, 1, 2, 0, 9]) },
  { name: "佐藤花子", calendarConnected: true, motivation: 5, busyHoursBySlot: hours([0, 9, 1, 2, 0, 1, 10, 2, 1, 0, 1, 0]) },
  { name: "鈴木一郎", calendarConnected: false, motivation: null, busyHoursBySlot: {} },
  { name: "高橋美咲", calendarConnected: true, motivation: 3, busyHoursBySlot: hours([9, 1, 2, 10, 1, 8, 2, 9, 1, 2, 9, 1]) },
  { name: "田中健太", calendarConnected: true, motivation: 2, busyHoursBySlot: hours([1, 9, 8, 0, 9, 2, 10, 1, 9, 8, 1, 9]) },
  { name: "伊藤舞", calendarConnected: true, motivation: 5, busyHoursBySlot: hours([0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0]) },
  { name: "渡辺翔太", calendarConnected: true, motivation: 3, busyHoursBySlot: hours([9, 1, 1, 2, 9, 1, 2, 9, 8, 1, 1, 9]) },
  { name: "中村愛", calendarConnected: false, motivation: null, busyHoursBySlot: {} },
  { name: "小林大輔", calendarConnected: true, motivation: 4, busyHoursBySlot: hours([1, 2, 9, 8, 1, 1, 2, 9, 9, 1, 1, 2]) },
  { name: "加藤凛", calendarConnected: true, motivation: 3, busyHoursBySlot: hours([1, 9, 1, 2, 1, 9, 8, 9, 1, 1, 9, 8]) },
  { name: "吉田颯太", calendarConnected: true, motivation: 5, busyHoursBySlot: hours([9, 1, 1, 9, 8, 1, 2, 1, 9, 9, 8, 1]) },
  { name: "山本さくら", calendarConnected: true, motivation: 4, busyHoursBySlot: hours([9, 1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 1]) },
];

function hours(values: number[]): Record<string, number> {
  const result: Record<string, number> = {};
  SLOTS.forEach((slot, i) => {
    result[slot.id] = values[i] ?? 12;
  });
  return result;
}

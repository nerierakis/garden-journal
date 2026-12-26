export function todayInJapan() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
}

export function displayDate(value?: string | null) {
  return value?.slice(0, 10).replaceAll("-", "/") || "未設定";
}

export function creationTime(value?: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
}

export function repeatLabel(days?: number | null) {
  if (!days) return "";
  return days === 1 ? "毎日" : days === 7 ? "毎週" : `${days}日ごと`;
}

// 月間表示用。曜日計算や月送りは閲覧端末のタイムゾーンに依存させない。
export function calendarGrid(value: string) {
  const [year, month] = value.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Math.ceil((start + count) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => {
    const day = index - start + 1;
    return day > 0 && day <= count ? `${value}-${String(day).padStart(2, "0")}` : null;
  });
}

export function shiftMonth(value: string, delta: number) {
  const [year, month] = value.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1 + delta, 1));
  if (next.getUTCFullYear() < 1000 || next.getUTCFullYear() > 9999) return value;
  return next.toISOString().slice(0, 7);
}

export function validDate(value: string | null) {
  if (!value || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return "";
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : "";
}

// 戻り先はアプリ内の固定パスだけに限定する。
export function returnTab(from: string | null, month: string, date: string) {
  if (from === "calendar") {
    const ym = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month) ? month : date.slice(0, 7);
    return { label: "カレンダー", href: "/plants/plants?tab=calender" + (ym ? `&month=${ym}` : "") };
  }
  if (from === "todo") return { label: "作業一覧", href: "/plants/plants?tab=todo" };
  if (from === "diaries") return { label: "日記", href: "/plants/plants?tab=diaries" };
}

// コマ給ノート：計算の部分（画面とは分けて、テストできるようにしている）
(function (root) {
  "use strict";

  const EXTRA_KINDS = {
    prep: "準備",
    report: "報告書・連絡",
    question: "質問対応・面談",
    grading: "採点",
    other: "その他",
  };

  // 2026年度 地域別最低賃金の全国加重平均（厚生労働省 https://www.mhlw.go.jp/stf/newpage_75950.html）
  const DEFAULT_MIN_WAGE = 1177;

  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

  function extraMinutes(rec) {
    const e = (rec && rec.extra) || {};
    return Object.keys(EXTRA_KINDS).reduce((sum, k) => sum + Math.max(0, num(e[k])), 0);
  }

  const pos = (v) => Math.max(0, num(v));

  // 記録に、そのときの勤務先の単価を写しておく（あとで単価を変えても、過去の月が変わらないように）
  function rateOf(rec, wp) {
    const r = rec.rates || {};
    const pick = (k, d) => (r[k] != null ? pos(r[k]) : pos(wp[k] != null ? wp[k] : d));
    return { komaPay: pick("komaPay", 0), komaMinutes: Math.max(1, pick("komaMinutes", 60) || 60), workPay: pick("workPay", 0), travel: pick("travel", 0) };
  }

  function monthSummary(wp, records, month, minWage) {
    const mine = records.filter((r) => r && r.workplaceId === wp.id && typeof r.date === "string" && r.date.slice(0, 7) === month);
    const byKind = {};
    for (const k of Object.keys(EXTRA_KINDS)) byKind[k] = 0;
    let koma = 0, classMin = 0, extraMin = 0, paidMin = 0, komaPayTotal = 0, workPayRaw = 0;
    const travelByDay = {};
    for (const r of mine) {
      const rate = rateOf(r, wp);
      const k = pos(r.koma);
      const ex = extraMinutes(r);
      // 業務給が出た分は、その日の授業外の時間より多くはならない
      const paid = Math.min(pos(r.paidMinutes), ex);
      koma += k; classMin += k * rate.komaMinutes; extraMin += ex; paidMin += paid;
      komaPayTotal += k * rate.komaPay; workPayRaw += paid * rate.workPay;
      for (const key of Object.keys(EXTRA_KINDS)) byKind[key] += pos((r.extra || {})[key]);
      // 交通費は、コマか授業外の時間がある日だけ、1日1回
      if ((k > 0 || ex > 0) && travelByDay[r.date] == null) travelByDay[r.date] = rate.travel;
    }
    const days = Object.keys(travelByDay).length;
    const workPayTotal = Math.floor(workPayRaw / 60);
    const travelTotal = Object.values(travelByDay).reduce((a, b) => a + b, 0);
    const wage = Math.floor(komaPayTotal) + workPayTotal;
    const totalMin = classMin + extraMin;
    const realHourly = totalMin > 0 ? Math.floor((wage * 60) / totalMin) : 0;
    // 授業だけの時給は、その月の記録の単価で出す（記録がなければ今の単価）
    const now = rateOf({}, wp);
    const classHourly = classMin > 0 ? Math.floor((komaPayTotal * 60) / classMin) : Math.floor((now.komaPay * 60) / now.komaMinutes);
    const mw = pos(minWage) || DEFAULT_MIN_WAGE;
    return {
      month, days, koma, classMin, extraMin, byKind, paidMin, unpaidMin: extraMin - paidMin,
      komaPayTotal: Math.floor(komaPayTotal), workPayTotal, travelTotal, total: wage + travelTotal,
      classHourly, realHourly, minWage: mw,
      belowMinWage: totalMin > 0 && realHourly < mw,
    };
  }

  // 読み込んだデータや保存データを、安全な形にそろえる（壊れた行は捨てる）
  function normalizeData(d) {
    if (!d || typeof d !== "object" || !Array.isArray(d.workplaces) || !Array.isArray(d.records)) throw new Error("形式が違います");
    const workplaces = d.workplaces
      .filter((w) => w && typeof w.id === "string" && typeof w.name === "string" && w.name.trim())
      .map((w) => ({ id: w.id, name: w.name.trim().slice(0, 40), komaPay: pos(w.komaPay), komaMinutes: Math.max(1, pos(w.komaMinutes) || 60), workPay: pos(w.workPay), travel: pos(w.travel) }));
    const ids = new Set(workplaces.map((w) => w.id));
    const records = d.records
      .filter((r) => r && ids.has(r.workplaceId) && typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
      .map((r) => {
        const extra = {};
        for (const k of Object.keys(EXTRA_KINDS)) extra[k] = pos((r.extra || {})[k]);
        const out = { workplaceId: r.workplaceId, date: r.date, koma: pos(r.koma), extra, paidMinutes: pos(r.paidMinutes) };
        if (r.rates && typeof r.rates === "object") out.rates = { komaPay: pos(r.rates.komaPay), komaMinutes: Math.max(1, pos(r.rates.komaMinutes) || 60), workPay: pos(r.rates.workPay), travel: pos(r.rates.travel) };
        return out;
      });
    return { workplaces, records, minWage: pos(d.minWage) || DEFAULT_MIN_WAGE };
  }

  function hm(min) {
    min = Math.round(min);
    const h = Math.floor(min / 60), m = min % 60;
    return (h ? h + "時間" : "") + (m || !h ? m + "分" : "");
  }
  const yen = (n) => n.toLocaleString("ja-JP") + "円";

  function monthReport(wp, records, month, minWage) {
    const s = monthSummary(wp, records, month, minWage);
    const lines = [];
    lines.push("【" + wp.name + "】" + Number(month.slice(0, 4)) + "年" + Number(month.slice(5, 7)) + "月の記録");
    lines.push("・出勤日数：" + s.days + "日／コマ数：" + s.koma + "コマ（授業 " + hm(s.classMin) + "）");
    const kinds = Object.entries(EXTRA_KINDS).filter(([k]) => s.byKind[k] > 0).map(([k, v]) => v + " " + hm(s.byKind[k]));
    lines.push("・授業外の時間：" + hm(s.extraMin) + (kinds.length ? "（" + kinds.join("、") + "）" : ""));
    lines.push("　うち業務給が出た時間：" + hm(s.paidMin) + "／出ていない時間：" + hm(s.unpaidMin));
    lines.push("・支給見込み：" + yen(s.total) + "（コマ給 " + yen(s.komaPayTotal) + "＋業務給 " + yen(s.workPayTotal) + "＋交通費 " + yen(s.travelTotal) + "）");
    lines.push("・授業だけの時給：" + yen(s.classHourly) + "／授業外も含めた実質時給：" + yen(s.realHourly) + "（比べた最低賃金：" + yen(s.minWage) + "）");
    return lines.join("\n");
  }

  // ---- すべての勤務先の合計（掛け持ち向け） ----
  function combinedSummary(workplaces, records, month, minWage) {
    const per = workplaces.map((wp) => ({ wp, s: monthSummary(wp, records, month, minWage) }));
    const sum = (k) => per.reduce((a, p) => a + p.s[k], 0);
    const byKind = {};
    for (const k of Object.keys(EXTRA_KINDS)) byKind[k] = per.reduce((a, p) => a + p.s.byKind[k], 0);
    const classMin = sum("classMin"), extraMin = sum("extraMin"), komaPayTotal = sum("komaPayTotal"), workPayTotal = sum("workPayTotal");
    const totalMin = classMin + extraMin, wage = komaPayTotal + workPayTotal;
    const realHourly = totalMin > 0 ? Math.floor((wage * 60) / totalMin) : 0;
    const mw = pos(minWage) || DEFAULT_MIN_WAGE;
    // 出勤日数は「どこかで働いた日」の数（同じ日に2か所なら1日）
    const daySet = new Set(records.filter((r) => r && typeof r.date === "string" && r.date.slice(0, 7) === month && workplaces.some((w) => w.id === r.workplaceId) && (pos(r.koma) > 0 || extraMinutes(r) > 0)).map((r) => r.date));
    return {
      month, days: daySet.size, koma: sum("koma"), classMin, extraMin, byKind, paidMin: sum("paidMin"), unpaidMin: sum("unpaidMin"),
      komaPayTotal, workPayTotal, travelTotal: sum("travelTotal"), total: sum("total"),
      classHourly: classMin > 0 ? Math.floor((komaPayTotal * 60) / classMin) : 0, realHourly, minWage: mw,
      // 最低賃金は勤務先（雇い主）ごとに比べるので、どこか1か所でも下回れば知らせる
      belowMinWage: per.some((p) => p.s.belowMinWage),
      belowNames: per.filter((p) => p.s.belowMinWage).map((p) => p.wp.name),
      perWorkplace: per.filter((p) => p.s.classMin + p.s.extraMin > 0).map((p) => ({ id: p.wp.id, name: p.wp.name, total: p.s.total, realHourly: p.s.realHourly, belowMinWage: p.s.belowMinWage })),
    };
  }

  function combinedReport(workplaces, records, month, minWage) {
    const s = combinedSummary(workplaces, records, month, minWage);
    const lines = ["【すべての勤務先】" + Number(month.slice(0, 4)) + "年" + Number(month.slice(5, 7)) + "月の合計"];
    lines.push("・出勤日数：" + s.days + "日／コマ数：" + s.koma + "コマ（授業 " + hm(s.classMin) + "）／授業外：" + hm(s.extraMin));
    lines.push("・支給見込み：" + yen(s.total) + "／実質時給：" + yen(s.realHourly) + "（比べた最低賃金：" + yen(s.minWage) + "）");
    for (const p of s.perWorkplace) lines.push("　- " + p.name + "：" + yen(p.total) + "（実質時給 " + yen(p.realHourly) + "）");
    return lines.join("\n");
  }

  // ---- 入力ミスの確認（エラーの文を配列で返す。空なら OK） ----
  // 空欄は0。数字でない・マイナスはエラー
  function parseNum(v) {
    if (v == null) return 0;
    const t = String(v).trim();
    if (t === "") return 0;
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }
  function isRealDate(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + "T00:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  }

  function validateRecord(input, wp) {
    const errs = [];
    if (!wp) errs.push("勤務先を選んでください。");
    if (!isRealDate(input.date)) errs.push("日付を選んでください。");
    const koma = parseNum(input.koma);
    if (!(koma >= 0)) errs.push("コマ数は0以上の数字で入れてください。");
    else if (koma > 20) errs.push("コマ数が多すぎます（1日20コマまで）。");
    else if (Math.round(koma * 2) !== koma * 2) errs.push("コマ数は0.5きざみで入れてください。");
    let ex = 0;
    for (const [k, label] of Object.entries(EXTRA_KINDS)) {
      const m = parseNum((input.extra || {})[k]);
      if (!(m >= 0)) errs.push("「" + label + "」の時間は0以上の数字（分）で入れてください。");
      else if (m > 1440) errs.push("「" + label + "」の時間が1日（1440分）を超えています。");
      else ex += m;
    }
    const paid = parseNum(input.paidMinutes);
    if (!(paid >= 0)) errs.push("業務給が出た時間は0以上の数字（分）で入れてください。");
    if (errs.length) return errs;
    if (koma === 0 && ex === 0) errs.push("コマ数か、授業の外で働いた時間を入れてください。");
    if (paid > ex) errs.push("業務給が出た時間（" + paid + "分）が、授業外の時間の合計（" + ex + "分）より多くなっています。");
    const mins = koma * rateOf({}, wp).komaMinutes + ex;
    if (mins > 1440) errs.push("授業と授業外の合計が1日（24時間）を超えています（" + hm(mins) + "）。分と時間を取り違えていないか確かめてください。");
    return errs;
  }

  function validateWorkplace(input, workplaces, editingId) {
    const errs = [];
    const name = String(input.name || "").trim();
    if (!name) errs.push("勤務先の名前を入れてください。");
    else if ((workplaces || []).some((w) => w.id !== editingId && w.name === name.slice(0, 40))) errs.push("同じ名前の勤務先がすでにあります。");
    const chk = (v, label, min, max) => {
      const n = parseNum(v);
      if (!(n >= min && n <= max)) errs.push(label + "は" + min.toLocaleString("ja-JP") + "〜" + max.toLocaleString("ja-JP") + "の数字で入れてください。");
    };
    chk(input.komaPay, "コマ給（円）", 1, 100000);
    chk(input.komaMinutes, "1コマの長さ（分）", 1, 600);
    chk(input.workPay, "業務給（円）", 0, 100000);
    chk(input.travel, "交通費（円）", 0, 100000);
    return errs;
  }

  function validateMinWage(v) {
    const n = parseNum(v);
    return n >= 500 && n <= 5000 ? [] : ["最低賃金は500〜5,000円の数字で入れてください。"];
  }

  // ---- CSV（表計算ソフトで開くため。month を省くとすべての月） ----
  function csvCell(v) {
    let t = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // 表計算ソフトで式として動かないように
    return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function recordsCsv(workplaces, records, month) {
    const head = ["日付", "勤務先", "コマ数", "1コマの分", "授業の分"].concat(Object.values(EXTRA_KINDS).map((v) => v + "（分）"), ["授業外の合計（分）", "業務給が出た分", "コマ給（円）", "業務給（円/時）", "交通費（円/日）"]);
    const byId = new Map(workplaces.map((w) => [w.id, w]));
    const rows = records
      .filter((r) => r && byId.has(r.workplaceId) && typeof r.date === "string" && (!month || r.date.slice(0, 7) === month))
      .slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .map((r) => {
        const wp = byId.get(r.workplaceId), rate = rateOf(r, wp), k = pos(r.koma), ex = extraMinutes(r);
        return [r.date, wp.name, k, rate.komaMinutes, k * rate.komaMinutes].concat(Object.keys(EXTRA_KINDS).map((key) => pos((r.extra || {})[key])), [ex, Math.min(pos(r.paidMinutes), ex), rate.komaPay, rate.workPay, rate.travel]);
      });
    return [head].concat(rows).map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  }

  const api = { EXTRA_KINDS, DEFAULT_MIN_WAGE, extraMinutes, monthSummary, monthReport, combinedSummary, combinedReport, hm, rateOf, normalizeData, parseNum, validateRecord, validateWorkplace, validateMinWage, recordsCsv };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.KomaLogic = api;
})(this);

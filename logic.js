// 月謝・振替ノート：計算の部分（画面とは分けて、テストできるようにしている）
(function (root) {
  "use strict";

  // 授業の種類
  const KINDS = {
    done: "実施",
    absentMakeup: "欠席（振替あり）",
    absentNoMakeup: "欠席（振替なし）",
    teacherOff: "講師都合の休み（振替あり）",
    makeupDone: "振替の実施",
  };

  function addDays(dateStr, days) {
    const d = new Date(dateStr + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function byDate(a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
  }

  // 振替の残りを計算する。
  // 「振替あり」の欠席・講師都合の休みを借りとし、振替の実施で古いもの（期限内）から消す。
  // today 時点で期限を過ぎたものは expired に入る。
  function makeupStatus(student, lessons, today) {
    const limit = Number(student.makeupDays) || 30;
    const mine = lessons.filter((l) => l.studentId === student.id).slice().sort(byDate);
    const owed = []; // { from, deadline, kind }
    for (const l of mine) {
      if (l.kind === "absentMakeup" || l.kind === "teacherOff") {
        owed.push({ from: l.date, deadline: addDays(l.date, limit), kind: l.kind });
      } else if (l.kind === "makeupDone") {
        // その日の時点で期限内の、一番古い借りを消す
        const i = owed.findIndex((o) => o.deadline >= l.date);
        if (i >= 0) owed.splice(i, 1);
      }
    }
    const remaining = owed.filter((o) => o.deadline >= today);
    const expired = owed.filter((o) => o.deadline < today);
    return { remaining, expired };
  }

  // 月（"YYYY-MM"）の集計と月謝
  function monthSummary(student, lessons, month) {
    const mine = lessons.filter((l) => l.studentId === student.id && l.date.slice(0, 7) === month);
    const count = (k) => mine.filter((l) => l.kind === k).length;
    const taught = count("done") + count("makeupDone");
    const absent = count("absentMakeup") + count("absentNoMakeup");
    const teacherOff = count("teacherOff");
    const amount = Number(student.amount) || 0;
    const fee = student.feeType === "perLesson" ? taught * amount : amount;
    return { month, taught, done: count("done"), makeupDone: count("makeupDone"), absent, teacherOff, fee };
  }

  function yen(n) {
    return n.toLocaleString("ja-JP") + "円";
  }

  function jpDate(s) {
    const [, m, d] = s.split("-");
    return Number(m) + "月" + Number(d) + "日";
  }

  // 保護者への連絡文
  function parentMessage(student, lessons, month, today) {
    const s = monthSummary(student, lessons, month);
    const mk = makeupStatus(student, lessons, today);
    const m = Number(month.slice(5, 7));
    const lines = [];
    const honorific = /(さん|くん|君|ちゃん|様)$/.test(student.name) ? "" : "さん";
    lines.push(student.name + honorific + "の保護者様");
    lines.push("");
    lines.push("いつもありがとうございます。" + m + "月の授業のご報告です。");
    lines.push("・授業回数：" + s.taught + "回" + (s.makeupDone ? "（うち振替" + s.makeupDone + "回）" : ""));
    if (s.absent) lines.push("・お休み：" + s.absent + "回");
    if (s.teacherOff) lines.push("・講師都合のお休み：" + s.teacherOff + "回");
    if (mk.remaining.length) {
      const first = mk.remaining[0].deadline;
      lines.push("・振替の残り：" + mk.remaining.length + "回（いちばん早い期限：" + jpDate(first) + "）");
    } else {
      lines.push("・振替の残り：なし");
    }
    const feeNote = student.feeType === "perLesson" ? "（" + yen(Number(student.amount) || 0) + "×" + s.taught + "回）" : "";
    lines.push("・" + m + "月分の月謝：" + yen(s.fee) + feeNote);
    lines.push("");
    lines.push("ご不明な点があればお知らせください。今後ともよろしくお願いいたします。");
    return lines.join("\n");
  }

  // 通知のIDは 32bit の正の整数にする（iOS の通知の決まり）
  function notifId(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return (h & 0x7fffffff) || 1;
  }

  // 振替期限の通知の予定。
  // 期限の daysBefore 日前の朝に1回。もうその日を過ぎていて、期限がまだ来ていなければ期限の日の朝に。
  // 同じ生徒・同じ日の通知は1つにまとめる。今日より前の予定は作らない。
  function reminderSchedule(students, lessons, today, daysBefore) {
    const before = daysBefore == null ? 3 : daysBefore;
    const map = new Map();
    for (const st of students) {
      const { remaining } = makeupStatus(st, lessons, today);
      for (const o of remaining) {
        let day = addDays(o.deadline, -before);
        if (day <= today) day = o.deadline > today ? o.deadline : null;
        if (!day) continue;
        const key = st.id + "|" + day;
        if (!map.has(key)) map.set(key, { student: st, date: day, deadlines: [] });
        map.get(key).deadlines.push(o.deadline);
      }
    }
    return [...map.values()]
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .map((g) => ({
        id: notifId(g.student.id + "|" + g.date),
        date: g.date,
        title: "振替の期限が近づいています",
        body: g.student.name + "：振替" + g.deadlines.length + "回分の期限が " + jpDate(g.deadlines.sort()[0]) + " です",
      }));
  }

  // 読み込んだデータや保存データを、安全な形にそろえる（壊れた行は捨てる）
  function normalizeData(d) {
    if (!d || typeof d !== "object" || !Array.isArray(d.students) || !Array.isArray(d.lessons)) throw new Error("形式が違います");
    const pos = (v) => Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0);
    const students = d.students
      .filter((s) => s && typeof s.id === "string" && typeof s.name === "string" && s.name.trim())
      .map((s) => ({ id: s.id, name: s.name.trim().slice(0, 40), feeType: s.feeType === "perLesson" ? "perLesson" : "monthly", amount: pos(s.amount), makeupDays: Math.max(1, pos(s.makeupDays) || 30) }));
    const ids = new Set(students.map((s) => s.id));
    const lessons = d.lessons
      .filter((l) => l && ids.has(l.studentId) && typeof l.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(l.date) && Object.prototype.hasOwnProperty.call(KINDS, l.kind))
      .map((l) => ({ studentId: l.studentId, date: l.date, kind: l.kind }));
    return { students, lessons };
  }

  const api = { KINDS, addDays, makeupStatus, monthSummary, parentMessage, reminderSchedule, notifId, normalizeData };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FeeLogic = api;
})(this);

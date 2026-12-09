/*!
 * metafit.js — Metafit 판정 엔진. 브라우저 밖으로 아무것도 보내지 않는다.
 *
 * 이관 목록(메타데이터 CSV)을 받아 여덟 신호로 규격 정합을 판정한다.
 *   S1 필수 요소(20) S2 식별번호(15) S3 생산일자(15) S4 제목(10)
 *   S5 공개여부·사유(15) S6 보존기간(10) S7 언어·문자(10) S8 중복 레코드(5)
 * 화면 문구는 app.js 가, 이 파일은 셈만 한다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

export const SIGNALS = [
  { key: "required", max: 20, ko: "필수 요소", en: "Required fields" },
  { key: "id", max: 15, ko: "식별번호", en: "Identifier" },
  { key: "date", max: 15, ko: "생산일자", en: "Dates" },
  { key: "title", max: 10, ko: "제목", en: "Titles" },
  { key: "access", max: 15, ko: "공개여부·사유", en: "Access & reason" },
  { key: "retention", max: 10, ko: "보존기간", en: "Retention" },
  { key: "lang", max: 10, ko: "언어·문자", en: "Language & text" },
  { key: "dup", max: 5, ko: "중복 레코드", en: "Duplicates" },
];

export const FIELDS = [
  { key: "id", ko: "식별번호", en: "Identifier", need: true, aliases: ["식별번호", "기록물번호", "등록번호", "관리번호", "id", "identifier", "ref", "recordid"] },
  { key: "title", ko: "제목", en: "Title", need: true, aliases: ["제목", "명칭", "건명", "title", "name"] },
  { key: "creator", ko: "생산자", en: "Creator", need: true, aliases: ["생산자", "생산기관", "작성자", "생산부서", "creator", "producer", "author"] },
  { key: "date", ko: "생산일자", en: "Date", need: true, aliases: ["생산일자", "생산연도", "날짜", "작성일", "date", "created", "issued"] },
  { key: "retention", ko: "보존기간", en: "Retention", need: false, aliases: ["보존기간", "보존기간구분", "retention", "period"] },
  { key: "access", ko: "공개여부", en: "Access", need: false, aliases: ["공개여부", "공개구분", "공개상태", "access", "disclosure"] },
  { key: "reason", ko: "공개사유", en: "Reason", need: false, aliases: ["공개사유", "비공개사유", "제한사유", "reason", "justification"] },
  { key: "language", ko: "언어", en: "Language", need: false, aliases: ["언어", "언어코드", "language", "lang"] },
  { key: "medium", ko: "매체", en: "Medium", need: false, aliases: ["매체", "매체유형", "유형", "medium", "format"] },
];

const REQUIRED = ["id", "title", "creator", "date"];

export const ACCESS_KO = { "공개": "public", "공개(원문)": "public", "부분공개": "partial", "비공개": "restricted", "보류": "hold" };
export const ACCESS_EN = { public: "public", "public(original)": "public", partial: "partial", restricted: "restricted", withheld: "hold", hold: "hold" };
export const REASONS = [
  "개인정보", "사생활", "법령상 비밀", "제3자 이익", "진행 중인 사안", "저작권", "시설 보안", "기타",
  "personal information", "privacy", "statutory secrecy", "third-party interest",
  "ongoing matter", "copyright", "facility security", "other",
];

export const RETENTION = [
  { ko: "영구", en: "permanent", family: "perm" },
  { ko: "준영구", en: "semi-permanent", family: "semi" },
  { ko: "30년", en: "30 years", family: "30" },
  { ko: "10년", en: "10 years", family: "10" },
  { ko: "5년", en: "5 years", family: "5" },
  { ko: "3년", en: "3 years", family: "3" },
  { ko: "1년", en: "1 year", family: "1" },
];

export const LANGS = ["ko", "en", "ja", "zh", "ko/en", "en/ko", "한국어", "영어", "일본어", "중국어", "korean", "english"];

const GRADES = [
  [95, "A+"], [90, "A"], [85, "B+"], [80, "B"], [70, "C"], [60, "D"], [0, "F"],
];

const MOJI = /[\uFFFD]|[ÃÂ]\S|[ìëê][\u0080-\u00BF]/;
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;

export const gradeOf = (score) => GRADES.find(([min]) => score >= min)[1];
export const round1 = (v) => Math.round(v * 10) / 10;

/* ── CSV 읽기 ─────────────────────────────────────────────── */

export function splitCells(line, delim) {
  const out = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cell); cell = ""; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

export function parseTable(text) {
  const raw = String(text || "").replace(/^\uFEFF/, "");
  if (!raw.trim()) return { ok: false, error: "empty" };
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const head = lines[0];
  const counts = [[",", (head.match(/,/g) || []).length], ["\t", (head.match(/\t/g) || []).length], [";", (head.match(/;/g) || []).length]];
  counts.sort((a, b) => b[1] - a[1]);
  const delim = counts[0][1] > 0 ? counts[0][0] : ",";
  const header = splitCells(head, delim).map((s) => s.trim());
  const cols = {};
  for (const f of FIELDS) {
    const idx = header.findIndex((h) => f.aliases.includes(h.toLowerCase().replace(/\s+/g, "")) || f.aliases.includes(h.toLowerCase()));
    if (idx >= 0) cols[f.key] = { index: idx, name: header[idx] };
  }
  if (!Object.keys(cols).length) return { ok: false, error: "header", header };
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCells(lines[i], delim);
    if (cells.some((c) => c.trim() !== "")) rows.push({ row: i + 1, cells });
  }
  if (!rows.length) return { ok: false, error: "empty", header };
  return { ok: true, delim, header, cols, rows };
}

/* ── 값 읽기 ──────────────────────────────────────────────── */

const cellOf = (row, cols, key) => {
  const c = cols[key];
  if (!c) return "";
  const v = row.cells[c.index];
  return v === undefined ? "" : String(v).trim();
};

export function readDate(value) {
  const s = String(value || "").trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    const valid = dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
    return valid ? { iso: s, y, m: mo, d, fmt: "iso" } : { iso: s, invalid: true, fmt: "iso" };
  }
  m = /^(\d{4})[./](\d{1,2})[./](\d{1,2})$/.exec(s);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    const valid = dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
    return valid ? { iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`, y, m: mo, d, fmt: "dotted" } : { invalid: true, fmt: "dotted" };
  }
  m = /^(\d{4})$/.exec(s);
  if (m) return { iso: `${s}-01-01`, y: Number(s), m: 1, d: 1, fmt: "year" };
  return { invalid: true, fmt: "none" };
}

export function readId(value, prefix) {
  const s = String(value || "").trim();
  const m = /^([A-Za-z가-힣]{2,6})-(\d{4})-(\d{1,5})$/.exec(s);
  if (!m) return { ok: false, reason: "shape" };
  if (prefix && m[1].toUpperCase() !== prefix.toUpperCase()) return { ok: false, reason: "prefix", head: m[1] };
  return { ok: true, head: m[1], year: Number(m[2]), serial: m[3] };
}

export function normalizeAccess(value) {
  const s = String(value || "").trim();
  if (!s) return { code: "", known: false };
  const lower = s.toLowerCase();
  if (ACCESS_KO[s]) return { code: ACCESS_KO[s], known: true };
  if (ACCESS_EN[lower]) return { code: ACCESS_EN[lower], known: true };
  return { code: lower, known: false };
}

export function normalizeRetention(value) {
  const s = String(value || "").trim();
  if (!s) return { code: "", known: false };
  const lower = s.toLowerCase();
  const hit = RETENTION.find((r) => r.ko === s || r.en === lower || r.family === lower);
  return hit ? { code: hit.family, known: true } : { code: lower, known: false };
}

/* ── 판정 ────────────────────────────────────────────────── */

const DEDUCT = {
  required: 3.0,
  id_shape: 2.0,
  "id-prefix": 0.5,
  id_dup: 3.0,
  id_blank: 3.0,
  date_missing: 3.0,
  date_format: 2.0,
  date_invalid: 2.5,
  date_future: 2.5,
  date_mismatch: 1.5,
  title_short: 1.0,
  title_long: 1.0,
  title_dup: 1.5,
  title_space: 0.5,
  title_ctrl: 1.5,
  access_unknown: 3.0,
  access_reason_missing: 4.0,
  access_reason_extra: 1.0,
  reason_code: 1.0,
  retention_unknown: 2.0,
  retention_missing: 2.0,
  lang_unknown: 1.5,
  mojibake: 3.0,
  dup_row: 1.5,
};

export const SEVERITY = {
  required: "high",
  id_blank: "high",
  id_dup: "high",
  date_missing: "high",
  date_future: "high",
  access_reason_missing: "high",
  mojibake: "high",
  missing_col: "high",
  id_shape: "med",
  "id-prefix": "low",
  date_format: "med",
  date_invalid: "med",
  date_mismatch: "med",
  title_short: "med",
  title_dup: "med",
  access_unknown: "med",
  retention_unknown: "med",
  retention_missing: "med",
  dup_row: "med",
  title_long: "low",
  title_space: "low",
  title_ctrl: "med",
  access_reason_extra: "low",
  reason_code: "low",
  lang_unknown: "low",
  bad_rows: "med",
};

export function analyze(text, opts = {}) {
  const parsed = parseTable(text);
  if (!parsed.ok) return parsed;
  const prefix = (opts.prefix || "").trim();
  const today = opts.today || "2026-12-09";
  const n = parsed.rows.length;

  const cols = parsed.cols;
  const missingCols = [];
  for (const f of FIELDS) {
    if (f.need && !cols[f.key]) missingCols.push(f.key);
  }

  const records = [];
  const seenId = new Map();
  const seenTitle = new Map();
  const seenRow = new Map();
  const issues = []; // {code, recordIndex, field, detail}

  const push = (code, index, field, detail = "") => {
    issues.push({ code, index, field, detail, severity: SEVERITY[code] || "low" });
  };

  parsed.rows.forEach((raw, i) => {
    const rec = {
      row: raw.row,
      id: cellOf(raw, cols, "id"),
      title: cellOf(raw, cols, "title"),
      creator: cellOf(raw, cols, "creator"),
      date: cellOf(raw, cols, "date"),
      retention: cellOf(raw, cols, "retention"),
      access: cellOf(raw, cols, "access"),
      reason: cellOf(raw, cols, "reason"),
      language: cellOf(raw, cols, "language"),
      medium: cellOf(raw, cols, "medium"),
      issues: [],
    };
    const add = (code, field, detail) => { push(code, i, field, detail); rec.issues.push(code); };

    // S1 필수 요소
    for (const key of REQUIRED) {
      if (!rec[key]) {
        if (key === "id") add("id_blank", "id");
        else if (key === "date") add("date_missing", "date");
        else add("required", key);
      }
    }

    // S2 식별번호
    if (rec.id) {
      const id = readId(rec.id, prefix);
      if (!id.ok) add(id.reason === "prefix" ? "id-prefix" : "id_shape", "id", rec.id);
      const keyNorm = rec.id.replace(/\s+/g, "").toUpperCase();
      if (seenId.has(keyNorm)) add("id_dup", "id", rec.id);
      else seenId.set(keyNorm, i);
      if (id.ok && rec.date) {
        const d = readDate(rec.date);
        if (!d.invalid && d.y && d.y !== id.year) add("date_mismatch", "date", `${id.year}≠${d.y}`);
      }
    }

    // S3 생산일자
    if (rec.date) {
      const d = readDate(rec.date);
      if (d.invalid) add("date_invalid", "date", rec.date);
      else {
        if (d.fmt !== "iso") add("date_format", "date", rec.date);
        if (d.iso > today) add("date_future", "date", d.iso);
        if (d.y < 1945) add("date_invalid", "date", rec.date);
      }
    }

    // S4 제목
    if (rec.title) {
      const t = rec.title;
      if (CTRL.test(t)) add("title_ctrl", "title");
      if (t.trim().length < 6) add("title_short", "title", t);
      if (t.length > 120) add("title_long", "title");
      if (t !== t.trim()) add("title_space", "title");
      const tnorm = t.trim().replace(/\s+/g, " ");
      if (seenTitle.has(tnorm)) add("title_dup", "title", t);
      else seenTitle.set(tnorm, i);
    }

    // S5 공개여부·사유
    if (rec.access) {
      const a = normalizeAccess(rec.access);
      if (!a.known) add("access_unknown", "access", rec.access);
      else if (a.code === "restricted" || a.code === "partial") {
        if (!rec.reason) add("access_reason_missing", "reason");
        else if (!REASONS.includes(rec.reason) && !REASONS.includes(rec.reason.toLowerCase())) add("reason_code", "reason", rec.reason);
      } else if (a.code === "public" && rec.reason) add("access_reason_extra", "reason", rec.reason);
    }

    // S6 보존기간
    if (rec.retention) {
      const r = normalizeRetention(rec.retention);
      if (!r.known) add("retention_unknown", "retention", rec.retention);
    } else if (cols.retention) {
      add("retention_missing", "retention");
    }

    // S7 언어·문자
    if (rec.language && !LANGS.includes(rec.language.toLowerCase())) add("lang_unknown", "language", rec.language);
    for (const key of ["title", "creator", "reason", "medium"]) {
      if (rec[key] && MOJI.test(rec[key])) { add("mojibake", key, rec[key]); break; }
    }

    // S8 중복 레코드
    const sig = [rec.title, rec.creator, rec.date, rec.retention].map((s) => s.trim().toLowerCase()).join("␟");
    if (rec.title && seenRow.has(sig)) add("dup_row", "title", rec.title);
    else seenRow.set(sig, i);

    rec.bad = rec.issues.length;
    rec.high = rec.issues.filter((c) => SEVERITY[c] === "high").length;
    records.push(rec);
  });

  if (missingCols.length) {
    issues.push({ code: "missing_col", index: -1, field: "", detail: missingCols.join(","), severity: "high" });
  }

  // ── 신호별 점수 — 짧은 목록일수록 한 건이 무겁다.
  const axes = {};
  const scale = Math.min(1, 30 / n);
  for (const s of SIGNALS) {
    let lost = 0;
    if (s.key === "required") {
      lost = issues.filter((x) => ["required", "id_blank", "date_missing"].includes(x.code)).length * DEDUCT.required;
    } else if (s.key === "id") {
      for (const x of issues) {
        if (x.code === "id_dup") lost += DEDUCT.id_dup;
        else if (x.code === "id_shape") lost += DEDUCT.id_shape;
        else if (x.code === "id-prefix") lost += DEDUCT["id-prefix"];
      }
    } else if (s.key === "date") {
      for (const x of issues) {
        if (x.code === "date_format") lost += DEDUCT.date_format;
        else if (x.code === "date_invalid") lost += DEDUCT.date_invalid;
        else if (x.code === "date_future") lost += DEDUCT.date_future;
        else if (x.code === "date_mismatch") lost += DEDUCT.date_mismatch;
      }
    } else if (s.key === "title") {
      for (const x of issues) {
        if (DEDUCT[x.code] && x.code.startsWith("title_")) lost += DEDUCT[x.code];
      }
    } else if (s.key === "access") {
      for (const x of issues) {
        if (DEDUCT[x.code] && ["access_unknown", "access_reason_missing", "access_reason_extra", "reason_code"].includes(x.code)) lost += DEDUCT[x.code];
      }
    } else if (s.key === "retention") {
      for (const x of issues) {
        if (x.code === "retention_unknown") lost += DEDUCT.retention_unknown;
        else if (x.code === "retention_missing") lost += DEDUCT.retention_missing;
      }
    } else if (s.key === "lang") {
      for (const x of issues) {
        if (x.code === "lang_unknown") lost += DEDUCT.lang_unknown;
        else if (x.code === "mojibake") lost += DEDUCT.mojibake;
      }
    } else if (s.key === "dup") {
      lost = issues.filter((x) => x.code === "dup_row").length * DEDUCT.dup_row;
    }
    axes[s.key] = Math.max(0, round1(s.max - lost * scale));
  }

  const score = round1(SIGNALS.reduce((sum, s) => sum + axes[s.key], 0));

  // ── 발견 묶음
  const findings = [];
  const byCode = new Map();
  for (const x of issues) {
    if (!byCode.has(x.code)) byCode.set(x.code, []);
    byCode.get(x.code).push(x);
  }
  for (const [code, list] of byCode) {
    const rows = [...new Set(list.filter((x) => x.index >= 0).map((x) => records[x.index].row))];
    findings.push({
      code,
      severity: SEVERITY[code] || "low",
      count: list.length,
      rows,
      data: { n: list.length, sample: list.filter((x) => x.detail).slice(0, 2).map((x) => x.detail) },
    });
  }
  findings.sort((a, b) => {
    const order = { high: 0, med: 1, low: 2 };
    return order[a.severity] - order[b.severity] || b.count - a.count;
  });

  const problemRecords = records.filter((r) => r.bad > 0).length;
  const fieldStats = FIELDS.map((f) => {
    const filled = records.filter((r) => r[f.key]).length;
    const problems = new Set(issues.filter((x) => x.field === f.key).map((x) => x.index)).size;
    return { key: f.key, ko: f.ko, en: f.en, present: Boolean(cols[f.key]), filled, problems };
  });

  const high = findings.filter((f) => f.severity === "high").length;
  const band = score >= 95 && high === 0 ? "ready" : score >= 80 ? "partial" : "poor";

  return {
    ok: true,
    total: n,
    prefix,
    today,
    ruleDate: RULE_DATE,
    version: VERSION,
    cols,
    missingCols,
    records,
    axes,
    score,
    grade: gradeOf(score),
    findings,
    stats: {
      problemRecords,
      highCount: findings.filter((f) => f.severity === "high").length,
      medCount: findings.filter((f) => f.severity === "med").length,
      lowCount: findings.filter((f) => f.severity === "low").length,
      problems: issues.filter((x) => x.index >= 0).length,
      idDup: findings.find((f) => f.code === "id_dup")?.count || 0,
      dupRows: findings.find((f) => f.code === "dup_row")?.count || 0,
      missingCells: issues.filter((x) => ["required", "id_blank", "date_missing"].includes(x.code)).length,
    },
    fields: fieldStats,
    band,
  };
}

export function toCsv(result, lang = "ko") {
  const ko = lang !== "en";
  const head = ko
    ? ["행", "식별번호", "제목", "문제 수", "문제"]
    : ["Row", "Identifier", "Title", "Issues", "Codes"];
  const lines = [head.join(",")];
  for (const r of result.records) {
    if (!r.bad) continue;
    const cells = [r.row, r.id, r.title, r.bad, r.issues.join(" ")];
    lines.push(cells.map((c) => {
      const s = String(c ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(","));
  }
  return "\ufeff" + lines.join("\r\n") + "\r\n";
}

export function blankResult() {
  return null;
}

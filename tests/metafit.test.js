import { describe, it, expect } from "vitest";
import {
  analyze, parseTable, readDate, readId, normalizeAccess, normalizeRetention,
  toCsv, gradeOf, SIGNALS, VERSION,
} from "../assets/metafit.js";
import { SAMPLE_BUSY_KO, SAMPLE_CLEAN_KO, SAMPLE_BUSY_EN, SAMPLE_CLEAN_EN, sample } from "../data/samples.js";

const opts = { prefix: "HB", today: "2026-12-09" };
const codes = (r) => r.findings.map((f) => f.code);
const code = (r, c) => r.findings.find((f) => f.code === c);

describe("목록 읽기", () => {
  it("쉼표 머리글에서 아는 열을 찾는다", () => {
    const p = parseTable("기록물번호,제목,생산자,생산일자\nHB-2026-0001,교육 계획,기획과,2026-01-02");
    expect(p.ok).toBe(true);
    expect(p.delim).toBe(",");
    expect(p.cols.id.name).toBe("기록물번호");
    expect(p.cols.date.name).toBe("생산일자");
    expect(p.rows.length).toBe(1);
  });

  it("탭 머리글을 읽는다", () => {
    const p = parseTable("Identifier\tTitle\tCreator\tDate\nHB-2026-0001\tTraining plan\tOffice\t2026-01-02");
    expect(p.ok).toBe(true);
    expect(p.delim).toBe("\t");
    expect(p.cols.title.index).toBe(1);
  });

  it("따옴표 안의 쉼표를 지킨다", () => {
    const p = parseTable('기록물번호,제목,생산자,생산일자\n"HB-2026-0001","교육, 훈련 계획","기획과",2026-01-02');
    expect(p.rows[0].cells[1]).toBe("교육, 훈련 계획");
  });

  it("BOM 을 지운다", () => {
    const p = parseTable("\ufeff기록물번호,제목,생산자,생산일자\nHB-2026-0001,교육 계획,기획과,2026-01-02");
    expect(p.ok).toBe(true);
    expect(p.header[0]).toBe("기록물번호");
  });

  it("빈 입력은 empty", () => {
    expect(parseTable("").error).toBe("empty");
    expect(parseTable("  \n\n").error).toBe("empty");
  });

  it("아는 열이 없는 머리글은 header 오류", () => {
    expect(parseTable("1,2,3\n4,5,6").error).toBe("header");
  });
});

describe("값 읽기", () => {
  it("ISO 날짜를 읽는다", () => {
    expect(readDate("2026-03-05")).toMatchObject({ iso: "2026-03-05", y: 2026, m: 3, d: 5, fmt: "iso" });
  });

  it("점·빗금 날짜는 형식을 표시한다", () => {
    expect(readDate("2026.03.05").fmt).toBe("dotted");
    expect(readDate("2026/3/5").iso).toBe("2026-03-05");
  });

  it("달력에 없는 날짜를 가려낸다", () => {
    expect(readDate("2026-02-30").invalid).toBe(true);
    expect(readDate("2026-13-01").invalid).toBe(true);
  });

  it("식별번호 꼴과 접두어를 본다", () => {
    expect(readId("HB-2026-0102", "HB")).toMatchObject({ ok: true, year: 2026 });
    expect(readId("HB2026-0102", "HB").ok).toBe(false);
    expect(readId("ZZ-2026-0102", "HB")).toMatchObject({ ok: false, reason: "prefix" });
  });

  it("공개여부·보존기간 값을 정규화한다", () => {
    expect(normalizeAccess("비공개")).toMatchObject({ code: "restricted", known: true });
    expect(normalizeAccess("Public")).toMatchObject({ code: "public", known: true });
    expect(normalizeAccess("대외비").known).toBe(false);
    expect(normalizeRetention("영구").code).toBe("perm");
    expect(normalizeRetention("10 years").code).toBe("10");
    expect(normalizeRetention("10年").known).toBe(false);
  });

  it("등급 경계", () => {
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(94.9)).toBe("A");
    expect(gradeOf(61.8)).toBe("D");
    expect(gradeOf(0)).toBe("F");
  });
});

describe("표본 판정", () => {
  it("손볼 곳이 많은 목록 — 61.8 D", () => {
    const r = analyze(SAMPLE_BUSY_KO, opts);
    expect(r.ok).toBe(true);
    expect(r.total).toBe(49);
    expect(r.score).toBeCloseTo(61.8, 1);
    expect(r.grade).toBe("D");
    expect(r.stats.problems).toBe(30);
    expect(r.stats.problemRecords).toBe(28);
    expect(r.band).toBe("poor");
  });

  it("영문 목록도 같은 점수", () => {
    const r = analyze(SAMPLE_BUSY_EN, opts);
    expect(r.score).toBeCloseTo(61.8, 1);
    expect(r.stats.problems).toBe(30);
  });

  it("규격에 맞는 목록 — 100 A+", () => {
    const r = analyze(SAMPLE_CLEAN_KO, opts);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.findings.length).toBe(0);
    expect(r.band).toBe("ready");
  });

  it("영문 규격 목록도 100", () => {
    expect(analyze(SAMPLE_CLEAN_EN, opts).score).toBe(100);
  });

  it("여덟 신호가 모두 100 이하다", () => {
    const r = analyze(SAMPLE_BUSY_KO, opts);
    for (const s of SIGNALS) {
      expect(r.axes[s.key]).toBeGreaterThanOrEqual(0);
      expect(r.axes[s.key]).toBeLessThanOrEqual(s.max);
    }
    const sum = SIGNALS.reduce((acc, s) => acc + r.axes[s.key], 0);
    expect(Math.abs(sum - r.score)).toBeLessThan(0.15);
  });

  it("고유한 지적을 모두 잡는다", () => {
    const r = analyze(SAMPLE_BUSY_KO, opts);
    for (const c of ["id_blank", "id_dup", "id_shape", "date_future", "date_invalid", "date_mismatch",
      "title_short", "title_dup", "access_reason_missing", "access_unknown", "retention_unknown",
      "retention_missing", "lang_unknown", "mojibake", "dup_row"]) {
      expect(codes(r)).toContain(c);
    }
    expect(code(r, "id_dup").count).toBe(1);
    expect(code(r, "date_future").count).toBe(1);
    expect(code(r, "mojibake").count).toBe(2);
  });

  it("문제 레코드는 행 번호를 가진다", () => {
    const r = analyze(SAMPLE_BUSY_KO, opts);
    const f = code(r, "id_dup");
    expect(f.rows.length).toBe(1);
    expect(f.rows[0]).toBeGreaterThan(1);
    const blank = r.records.filter((x) => !x.id);
    expect(blank.length).toBe(2);
    expect(blank.every((x) => x.issues.includes("id_blank"))).toBe(true);
  });

  it("미래 날짜를 기준일로 가른다", () => {
    const later = analyze(SAMPLE_BUSY_KO, { ...opts, today: "2028-01-01" });
    expect(codes(later)).not.toContain("date_future");
  });
});

describe("작은 목록·열 누락", () => {
  const small = "기록물번호,제목,생산자,생산일자\nHB-2026-0001,교육 계획,기획과,2026-01-02\nHB-2026-0001,교육 결과,기획과,2026-02-03";

  it("두 줄짜리 목록에서도 겹친 번호를 잡는다", () => {
    const r = analyze(small, opts);
    expect(codes(r)).toContain("id_dup");
    expect(r.axes.id).toBeLessThanOrEqual(12);
  });

  it("열이 없으면 그 사실을 남긴다", () => {
    const r = analyze(small, opts);
    expect(r.missingCols).toEqual([]);
    const thin = analyze("기록물번호,제목\nHB-2026-0001,교육 계획", opts);
    expect(thin.missingCols).toContain("creator");
    expect(codes(thin)).toContain("missing_col");
  });

  it("레코드가 적으면 한 건이 더 무겁다", () => {
    const head = "기록물번호,제목,생산자,생산일자\n";
    const dupRow = "HB-2026-0001,교육 계획,기획과,2026-01-02\n";
    const few = analyze(head + dupRow + dupRow, opts);
    const rest = Array.from({ length: 48 }, (_, i) => `HB-2026-${String(100 + i).padStart(4, "0")},교육 계획 ${i},기획과,2026-01-02\n`).join("");
    const many = analyze(head + dupRow + dupRow + rest, opts);
    expect(15 - few.axes.id).toBeGreaterThan(15 - many.axes.id);
  });
});

describe("내보내기", () => {
  it("CSV 는 문제 레코드만 쓴다", () => {
    const r = analyze(SAMPLE_BUSY_KO, opts);
    const csv = toCsv(r, "ko");
    const lines = csv.trim().split(/\r\n/);
    expect(lines[0]).toContain("식별번호");
    expect(lines.length).toBe(r.stats.problemRecords + 1);
  });

  it("영문 CSV 머리글", () => {
    const csv = toCsv(analyze(SAMPLE_CLEAN_KO, opts), "en");
    expect(csv.replace(/^\ufeff/, "").split(/\r\n/)[0]).toBe("Row,Identifier,Title,Issues,Codes");
  });

  it("표본 선택", () => {
    expect(sample("clean", "en")).toBe(SAMPLE_CLEAN_EN);
    expect(sample("busy", "ko")).toBe(SAMPLE_BUSY_KO);
  });

  it("버전", () => {
    expect(VERSION).toBe("1.0.0");
  });
});

/*!
 * app.js — Metafit 화면. 셈은 metafit.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, SIGNALS, FIELDS, VERSION, RULE_DATE } from "./metafit.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let gridScope = "all";

const d1 = (v) => Number(v).toFixed(1);
const SIGNAL_OF = {
  required: ["required", "id_blank", "date_missing"],
  id: ["id_shape", "id_dup", "id-prefix", "id_blank"],
  date: ["date_missing", "date_format", "date_invalid", "date_future", "date_mismatch"],
  title: ["title_short", "title_long", "title_dup", "title_space", "title_ctrl"],
  access: ["access_unknown", "access_reason_missing", "access_reason_extra", "reason_code"],
  retention: ["retention_unknown", "retention_missing"],
  lang: ["lang_unknown", "mojibake"],
  dup: ["dup_row"],
};

const T = {
  ko: {
    ready: (s) => `레코드 ${NF.format(s.total)}건 · 필드 ${NF.format(s.fields)} · 접두어 ${s.prefix || "—"} · 기준일 ${s.today}`,
    empty: "목록을 기다리는 중입니다.",
    noDoc: "판정할 목록이 없습니다.",
    badHeader: (h) => `머리글에서 아는 열을 찾지 못했습니다. 지금 머리글: ${h || "없음"}`,
    emptyTable: "표에 읽을 행이 없습니다.",
    missingCols: (c) => `필수 열이 없습니다: ${c}`,
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "규격을 벗어난 자리를 찾지 못했습니다. 남은 것은 사람이 확인할 몫입니다.",
    axes: SIGNALS.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    field: FIELDS.reduce((o, f) => ({ ...o, [f.key]: f.ko }), {}),
    code: {
      required: {
        title: (d) => `필수 칸이 비었습니다 — ${d.label}`,
        text: (d) => `${NF.format(d.n)}개 레코드의 ${d.label} 칸이 비어 있습니다. 이관 목록에서 필수 요소가 빠지면 받는 쪽에서 레코드를 식별하거나 정리할 수 없습니다.`,
      },
      id_blank: {
        title: () => "식별번호가 없습니다",
        text: (d) => `${NF.format(d.n)}개 레코드에 식별번호가 없습니다. 번호 없는 레코드는 이관 뒤에 다시 찾을 수 없습니다.`,
      },
      date_missing: {
        title: () => "생산일자가 없습니다",
        text: (d) => `${NF.format(d.n)}개 레코드에 생산일자가 없습니다. 생산일자가 없으면 보존기간 기산점도 정할 수 없습니다.`,
      },
      id_shape: {
        title: () => "식별번호 꼴이 다릅니다",
        text: (d) => `${NF.format(d.n)}건이 기대한 꼴(접두어-연도-일련번호)이 아닙니다. 예: ${d.sample.join(", ") || "—"}. 꼴이 섞이면 정렬과 대조가 어긋납니다.`,
      },
      "id-prefix": {
        title: () => "다른 기관 접두어",
        text: (d) => `${NF.format(d.n)}건의 접두어가 이 기관의 것과 다릅니다. 예: ${d.sample.join(", ") || "—"}. 다른 기관 목록이 섞였는지 확인하세요.`,
      },
      id_dup: {
        title: () => "식별번호가 겹칩니다",
        text: (d) => `${NF.format(d.n)}건의 번호가 앞선 레코드와 같습니다. 같은 번호가 둘이면 어느 쪽이 원본인지 사람이 정해야 하고, 이관 시스템은 둘 중 하나를 잃을 수 있습니다.`,
      },
      date_format: {
        title: () => "날짜 표기가 다릅니다",
        text: (d) => `${NF.format(d.n)}건이 YYYY-MM-DD가 아닙니다. 예: ${d.sample.join(", ") || "—"}. 표기가 섞이면 정렬에서 2026.03.05가 2026-03-05보다 뒤로 갑니다.`,
      },
      date_invalid: {
        title: () => "달력에 없는 날짜",
        text: (d) => `${NF.format(d.n)}건의 날짜가 달력에 없습니다. 예: ${d.sample.join(", ") || "—"}.`,
      },
      date_future: {
        title: () => "기준일 뒤 날짜",
        text: (d) => `${NF.format(d.n)}건의 생산일자가 기준일(${d.today}) 뒤입니다. 예: ${d.sample.join(", ") || "—"}. 아직 생산되지 않은 기록물이거나 연도 오기입니다.`,
      },
      date_mismatch: {
        title: () => "번호의 연도와 생산일자가 다릅니다",
        text: (d) => `${NF.format(d.n)}건에서 식별번호의 연도와 생산일자의 연도가 다릅니다. 예: ${d.sample.join(", ")}. 연도가 바뀌며 번호를 고치지 않았는지 확인하세요.`,
      },
      title_short: {
        title: () => "제목이 너무 짧습니다",
        text: (d) => `${NF.format(d.n)}건의 제목이 6자보다 짧습니다. 예: ${d.sample.join(", ") || "—"}. 검색과 인용에서 무엇인지 알 수 없습니다.`,
      },
      title_long: {
        title: () => "제목이 너무 깁니다",
        text: (d) => `${NF.format(d.n)}건의 제목이 120자를 넘습니다. 목록 화면과 라벨에서 잘립니다.`,
      },
      title_dup: {
        title: () => "같은 제목이 여러 번",
        text: (d) => `${NF.format(d.n)}건의 제목이 앞선 레코드와 같습니다. 같은 사안의 판본인지, 다른 사안인지 제목만으로는 알 수 없습니다.`,
      },
      title_space: {
        title: () => "제목 앞뒤에 빈칸",
        text: (d) => `${NF.format(d.n)}건의 제목 앞뒤에 빈칸이 있습니다. 정렬과 대조에서 같은 제목이 다르게 잡힙니다.`,
      },
      title_ctrl: {
        title: () => "제목에 제어문자",
        text: (d) => `${NF.format(d.n)}건의 제목에 보이지 않는 제어문자가 있습니다. 내보내기에서 행이 깨질 수 있습니다.`,
      },
      access_unknown: {
        title: () => "공개여부 값을 모릅니다",
        text: (d) => `${NF.format(d.n)}건의 공개여부가 정해진 값(공개·부분공개·비공개·보류)이 아닙니다. 예: ${d.sample.join(", ") || "—"}.`,
      },
      access_reason_missing: {
        title: () => "비공개인데 사유가 없습니다",
        text: (d) => `${NF.format(d.n)}건이 비공개·부분공개인데 공개사유가 비어 있습니다. 사유 없는 비공개는 나중에 공개 심의에서 다시 문제가 됩니다.`,
      },
      access_reason_extra: {
        title: () => "공개인데 사유가 적혔습니다",
        text: (d) => `${NF.format(d.n)}건이 공개인데 사유가 적혀 있습니다. 공개 전환 뒤 사유를 지우지 않은 것으로 보입니다.`,
      },
      reason_code: {
        title: () => "사유 코드를 모릅니다",
        text: (d) => `${NF.format(d.n)}건의 사유가 정해진 코드가 아닙니다. 예: ${d.sample.join(", ") || "—"}. 자유 문장은 집계에서 빠집니다.`,
      },
      retention_unknown: {
        title: () => "보존기간 값을 모릅니다",
        text: (d) => `${NF.format(d.n)}건의 보존기간이 정해진 값(영구·준영구·30년·10년·5년·3년·1년)이 아닙니다. 예: ${d.sample.join(", ") || "—"}.`,
      },
      retention_missing: {
        title: () => "보존기간이 비었습니다",
        text: (d) => `${NF.format(d.n)}건의 보존기간이 비어 있습니다. 보존기간이 없으면 이관 뒤 폐기 시점을 정할 수 없습니다.`,
      },
      lang_unknown: {
        title: () => "언어 코드를 모릅니다",
        text: (d) => `${NF.format(d.n)}건의 언어가 정해진 코드(ko·en·ja·zh 등)가 아닙니다. 예: ${d.sample.join(", ") || "—"}.`,
      },
      mojibake: {
        title: () => "글자가 깨졌습니다",
        text: (d) => `${NF.format(d.n)}건의 값에 깨진 문자(모지바케)가 있습니다. 예: ${d.sample.join(", ") || "—"}. 저장할 때 인코딩이 어긋난 것으로 보입니다.`,
      },
      dup_row: {
        title: () => "같은 레코드가 두 번",
        text: (d) => `${NF.format(d.n)}건이 앞선 레코드와 제목·생산자·날짜·보존기간이 모두 같습니다. 중복 생산이거나 두 번 적재된 것입니다.`,
      },
      missing_col: {
        title: () => "필수 열이 없습니다",
        text: (d) => `이 목록에 ${d.cols} 열이 없습니다. 없는 열은 판정하지 못하고, 그 사실을 보고서에 적습니다.`,
      },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 사람이 확인할 몫입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      required: "비어 있는 필수 칸을 처리과 원본 대장에서 채우세요. 채울 수 없으면 빈칸으로 두지 말고 '미상'으로 적고 사유를 남기세요.",
      id: "겹친 번호와 꼴이 다른 번호를 원본 대장과 맞추세요. 번호를 고치면 그 번호를 인용한 다른 문서도 함께 고쳐야 합니다.",
      date: "날짜 표기를 YYYY-MM-DD로 통일하고, 달력에 없는 날짜와 기준일 뒤 날짜를 원본과 맞추세요.",
      title: "짧은 제목은 사안이 드러나게 늘리고, 같은 제목이 둘이면 판본임을 제목에 적으세요(예: 1차, 수정).",
      access: "비공개·부분공개에는 사유 코드를 붙이고, 공개로 바뀐 레코드에서는 사유를 지우세요.",
      retention: "보존기간을 기록관리표의 값으로 맞추세요. '미정'은 목록에 남길 값이 아니라 결정해야 할 일입니다.",
      lang: "언어 코드를 정해진 값으로 바꾸고, 깨진 글자는 원본에서 다시 받아 인코딩(UTF-8)을 확인하세요.",
      dup: "같은 레코드가 두 번 들어왔는지 확인하고, 하나를 남기거나 두 레코드가 다르다면 제목에 차이를 적으세요.",
    },
    report: (r) => {
      const L = [];
      const codeCount = (codes) => r.findings.filter((f) => codes.includes(f.code)).reduce((s, f) => s + f.count, 0);
      L.push(`레코드 ${NF.format(r.total)}건(필드 ${NF.format(r.fields.length)}종, 접두어 ${r.prefix || "지정 없음"}, 기준일 ${r.today})을 여덟 신호로 판정했습니다.`);
      L.push(`필수 칸 누락 ${NF.format(codeCount(SIGNAL_OF.required))}건, 식별번호 문제 ${NF.format(codeCount(["id_shape", "id_dup", "id-prefix"]))}건, 생산일자 문제 ${NF.format(codeCount(["date_format", "date_invalid", "date_future", "date_mismatch"]))}건, 제목 문제 ${NF.format(codeCount(SIGNAL_OF.title))}건입니다.`);
      L.push(`공개여부·사유 문제 ${NF.format(codeCount(SIGNAL_OF.access))}건, 보존기간 문제 ${NF.format(codeCount(SIGNAL_OF.retention))}건, 언어·문자 문제 ${NF.format(codeCount(SIGNAL_OF.lang))}건, 중복 레코드 ${NF.format(codeCount(["dup_row"]))}건입니다.`);
      L.push(`문제가 있는 레코드는 ${NF.format(r.stats.problemRecords)}건(전체의 ${Math.round((r.stats.problemRecords / r.total) * 100)}%)이고, 그 가운데 높은 지적이 붙은 레코드는 ${NF.format(r.records.filter((x) => x.high > 0).length)}건입니다.`);
      L.push(`판정은 ${r.score.toFixed(1)}점 ${r.grade}이며, 여덟 신호는 ${SIGNALS.map((s) => `${EN ? s.en : s.ko} ${r.axes[s.key]}/${s.max}`).join(" · ")}입니다.`);
      L.push(`이 판정은 목록의 형식만 봅니다. 제목과 내용의 일치, 실제 기록물과 목록의 대조, 보존기간 값의 적정성은 보지 못합니다.${r.missingCols.length ? ` ${r.missingCols.join(", ")} 열이 없어 그 신호는 판정하지 못했습니다.` : ""}`);
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 5MB보다 큽니다. 필요한 부분만 잘라 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    gridNote: (a, b) => `${NF.format(a)} / ${NF.format(b)}행`,
    gridEmpty: "보여 줄 레코드가 없습니다.",
    gridLegend: "칸이 차 있으면 그 신호에서 문제가 나온 레코드입니다. 색은 같고, 오른쪽 숫자가 그 레코드의 문제 수입니다.",
    fieldNote: (n) => `${NF.format(n)}종`,
    fieldFill: (f, n) => `${NF.format(f)} / ${NF.format(n)}`,
    kNote: (r) => `신호 ${NF.format(r.stats.problems)}건이 ${NF.format(r.stats.problemRecords)}개 레코드에 흩어져 있습니다. 가장 많은 신호는 ${EN ? "…" : "…"}입니다.`,
    kNote2: (name, n) => `가장 많은 지적은 ${name}(${NF.format(n)}건)입니다.`,
    recordEmpty: "문제가 있는 레코드가 없습니다.",
    recordNote: (shown, total) => `문제 레코드 ${NF.format(total)}건 가운데 ${NF.format(shown)}건을 보여 줍니다. 전체는 CSV로 내려받으세요.`,
    band: {
      ready: "이대로 이관해도 되는 목록 — 남은 것은 사람이 확인할 몫",
      partial: "고칠 레코드가 있음 — 높은 지적부터",
      poor: "먼저 볼 자리 많음 — 식별번호·필수 칸부터",
    },
  },
  en: {
    ready: (s) => `${NF.format(s.total)} records · ${NF.format(s.fields)} fields · prefix ${s.prefix || "—"} · as of ${s.today}`,
    empty: "Waiting for a list.",
    noDoc: "No list to judge.",
    badHeader: (h) => `No known column in the header. Header now: ${h || "none"}`,
    emptyTable: "The table has no rows to read.",
    missingCols: (c) => `Required columns missing: ${c}`,
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was found outside the schema. What remains is for a person to check.",
    axes: SIGNALS.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    field: FIELDS.reduce((o, f) => ({ ...o, [f.key]: f.en }), {}),
    code: {
      required: {
        title: (d) => `Required cell empty — ${d.label}`,
        text: (d) => `${NF.format(d.n)} records have no ${d.label}. A transfer list without its required elements cannot be identified or arranged by the receiving side.`,
      },
      id_blank: {
        title: () => "No identifier",
        text: (d) => `${NF.format(d.n)} records have no identifier. A record without a number cannot be found again after transfer.`,
      },
      date_missing: {
        title: () => "No production date",
        text: (d) => `${NF.format(d.n)} records have no production date. Without it the retention clock cannot start.`,
      },
      id_shape: {
        title: () => "Identifier shape differs",
        text: (d) => `${NF.format(d.n)} identifiers are not in prefix-year-serial form. Examples: ${d.sample.join(", ") || "—"}. Mixed shapes break sorting and reconciliation.`,
      },
      "id-prefix": {
        title: () => "Another institution's prefix",
        text: (d) => `${NF.format(d.n)} identifiers carry a prefix that is not this institution's. Examples: ${d.sample.join(", ") || "—"}. Check whether another institution's list was mixed in.`,
      },
      id_dup: {
        title: () => "Identifiers collide",
        text: (d) => `${NF.format(d.n)} identifiers repeat an earlier record's. When two records share a number, a person must decide which is the original, and the transfer system may keep only one.`,
      },
      date_format: {
        title: () => "Date format differs",
        text: (d) => `${NF.format(d.n)} dates are not YYYY-MM-DD. Examples: ${d.sample.join(", ") || "—"}. Mixed formats sort wrongly.`,
      },
      date_invalid: {
        title: () => "Date not on the calendar",
        text: (d) => `${NF.format(d.n)} dates do not exist on the calendar. Examples: ${d.sample.join(", ") || "—"}.`,
      },
      date_future: {
        title: () => "Date after the reference day",
        text: (d) => `${NF.format(d.n)} production dates fall after ${d.today}. Examples: ${d.sample.join(", ") || "—"}. Either not yet produced or a year was mistyped.`,
      },
      date_mismatch: {
        title: () => "Year in the number differs from the date",
        text: (d) => `${NF.format(d.n)} records carry a year in the identifier that differs from the date. Examples: ${d.sample.join(", ")}. Check whether the number was left behind when the year changed.`,
      },
      title_short: {
        title: () => "Title is too short",
        text: (d) => `${NF.format(d.n)} titles are shorter than six characters. Examples: ${d.sample.join(", ") || "—"}. Search and citation cannot tell what they are.`,
      },
      title_long: {
        title: () => "Title is too long",
        text: (d) => `${NF.format(d.n)} titles exceed 120 characters. They will be cut in lists and labels.`,
      },
      title_dup: {
        title: () => "Same title more than once",
        text: (d) => `${NF.format(d.n)} titles repeat an earlier record's. Whether it is another version of the same matter cannot be told from the title alone.`,
      },
      title_space: {
        title: () => "Space around the title",
        text: (d) => `${NF.format(d.n)} titles carry a leading or trailing space. The same title sorts differently.`,
      },
      title_ctrl: {
        title: () => "Control character in the title",
        text: (d) => `${NF.format(d.n)} titles contain an invisible control character. Exports can break rows.`,
      },
      access_unknown: {
        title: () => "Unknown access value",
        text: (d) => `${NF.format(d.n)} access values are not one of public, partial, restricted or withheld. Examples: ${d.sample.join(", ") || "—"}.`,
      },
      access_reason_missing: {
        title: () => "Restricted with no reason",
        text: (d) => `${NF.format(d.n)} records are restricted or partial but carry no reason. An unexplained restriction returns as a problem at the next disclosure review.`,
      },
      access_reason_extra: {
        title: () => "Public yet a reason is given",
        text: (d) => `${NF.format(d.n)} records are public but still carry a reason. The reason was probably not cleared after the change.`,
      },
      reason_code: {
        title: () => "Unknown reason code",
        text: (d) => `${NF.format(d.n)} reasons are not one of the set codes. Examples: ${d.sample.join(", ") || "—"}. Free text drops out of the count.`,
      },
      retention_unknown: {
        title: () => "Unknown retention value",
        text: (d) => `${NF.format(d.n)} retention values are not one of permanent, semi-permanent, 30, 10, 5, 3 or 1 year. Examples: ${d.sample.join(", ") || "—"}.`,
      },
      retention_missing: {
        title: () => "Retention is empty",
        text: (d) => `${NF.format(d.n)} records have no retention. Without it the destruction point cannot be set after transfer.`,
      },
      lang_unknown: {
        title: () => "Unknown language code",
        text: (d) => `${NF.format(d.n)} language values are not one of ko, en, ja, zh and the like. Examples: ${d.sample.join(", ") || "—"}.`,
      },
      mojibake: {
        title: () => "Text is broken",
        text: (d) => `${NF.format(d.n)} values contain mojibake. Examples: ${d.sample.join(", ") || "—"}. The encoding went wrong when the file was saved.`,
      },
      dup_row: {
        title: () => "Same record twice",
        text: (d) => `${NF.format(d.n)} records repeat an earlier record's title, creator, date and retention. Either produced twice or loaded twice.`,
      },
      missing_col: {
        title: () => "Required column missing",
        text: (d) => `This list has no ${d.cols} column. That signal cannot be judged, and the report says so.`,
      },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is for a person to check.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      required: "Fill the empty required cells from the unit's source ledger. Where it cannot be filled, do not leave it blank: write 'unknown' and the reason.",
      id: "Reconcile colliding and mis-shaped numbers with the source ledger. Changing a number means changing every document that cites it.",
      date: "Unify dates as YYYY-MM-DD, and correct dates not on the calendar or after the reference day against the original.",
      title: "Extend short titles so the matter is visible, and mark versions in the title when two records share one (e.g. first, revised).",
      access: "Attach a reason code to restricted and partial records, and clear the reason on records that became public.",
      retention: "Set retention to the value in the records schedule. 'Undecided' is not a value to keep in the list; it is a decision to make.",
      lang: "Replace language values with the set codes, and re-fetch broken text from the original to check UTF-8.",
      dup: "Check whether the same record came in twice. Keep one, or state the difference in the title when both are real.",
    },
    report: (r) => {
      const L = [];
      const codeCount = (codes) => r.findings.filter((f) => codes.includes(f.code)).reduce((s, f) => s + f.count, 0);
      L.push(`${NF.format(r.total)} records (${NF.format(r.fields.length)} fields, prefix ${r.prefix || "none"}, as of ${r.today}) were judged against eight signals.`);
      L.push(`Missing required cells: ${NF.format(codeCount(SIGNAL_OF.required))}; identifier problems: ${NF.format(codeCount(["id_shape", "id_dup", "id-prefix"]))}; date problems: ${NF.format(codeCount(["date_format", "date_invalid", "date_future", "date_mismatch"]))}; title problems: ${NF.format(codeCount(SIGNAL_OF.title))}.`);
      L.push(`Access and reason: ${NF.format(codeCount(SIGNAL_OF.access))}; retention: ${NF.format(codeCount(SIGNAL_OF.retention))}; language and text: ${NF.format(codeCount(SIGNAL_OF.lang))}; duplicate records: ${NF.format(codeCount(["dup_row"]))}.`);
      L.push(`${NF.format(r.stats.problemRecords)} records carry a problem (${Math.round((r.stats.problemRecords / r.total) * 100)}% of the list), and ${NF.format(r.records.filter((x) => x.high > 0).length)} of them carry a high finding.`);
      L.push(`The verdict is ${r.score.toFixed(1)} ${r.grade}: ${SIGNALS.map((s) => `${EN ? s.en : s.ko} ${r.axes[s.key]}/${s.max}`).join(" · ")}.`);
      L.push(`This verdict reads the form of the list only. Whether a title matches its content, whether the list matches the records themselves, and whether a retention value is right are not seen here.${r.missingCols.length ? ` Without the ${r.missingCols.join(", ")} column those signals could not be judged.` : ""}`);
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 5 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    gridNote: (a, b) => `${NF.format(a)} / ${NF.format(b)} rows`,
    gridEmpty: "No record to show.",
    gridLegend: "A filled cell marks a record with a problem in that signal. The number at the right is that record's problem count.",
    fieldNote: (n) => `${NF.format(n)} fields`,
    fieldFill: (f, n) => `${NF.format(f)} / ${NF.format(n)}`,
    kNote: (r) => `${NF.format(r.stats.problems)} findings spread across ${NF.format(r.stats.problemRecords)} records.`,
    kNote2: (name, n) => `The largest is ${name} (${NF.format(n)}).`,
    recordEmpty: "No record carries a problem.",
    recordNote: (shown, total) => `Showing ${NF.format(shown)} of ${NF.format(total)} problem records. Download the CSV for all of them.`,
    band: {
      ready: "A list that can go as it is — what remains is for a person to check",
      partial: "Records to fix — high findings first",
      poor: "Many places to look first — identifiers and required cells",
    },
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;
const fieldName = (key) => t.field[key] || key;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-records", "#k-fields", "#k-bad", "#k-dup"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#signal-grid", "#grid-legend", "#field-bars", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#record-table tbody").innerHTML = "";
  $("#grid-note").textContent = "—";
  $("#field-note").textContent = "—";
  $("#record-note").textContent = "—";
  $("#k-note").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value, {
    prefix: $("#prefix-input").value,
    today: $("#today-input").value || "2026-12-09",
    ignoreFuture: $("#scope-select").value === "ignore",
  });
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader(r.header ? r.header.join(", ") : "");
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  const missing = r.missingCols.map(fieldName).join(", ");
  $("#input-status").textContent = missing ? t.missingCols(missing) : t.ready({ total: r.total, fields: r.fields.length, prefix: r.prefix, today: r.today });
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = SIGNALS.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderGrid(r);
  renderFields(r);
  renderKpis(r);
  renderRecords(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of SIGNALS) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingTitle(code, data) {
  const c = t.code[code];
  return c ? c.title(data) : code;
}
function findingText(code, data) {
  const c = t.code[code];
  return c ? c.text(data) : "";
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const data = findingData(f, r);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = findingTitle(f.code, data);
    head.appendChild(h);
    if (f.rows && f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}행` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = findingText(f.code, data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function findingData(f, r) {
  const data = { ...f.data, today: r.today, cols: r.missingCols.map(fieldName).join(", ") };
  if (f.code === "required") {
    const counts = {};
    for (const rec of r.records) {
      for (const key of ["title", "creator"]) {
        if (!rec[key]) counts[key] = (counts[key] || 0) + 1;
      }
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    data.label = top ? fieldName(top[0]) : "";
  }
  return data;
}

function renderGrid(r) {
  const box = $("#signal-grid");
  box.innerHTML = "";
  const rows = gridScope === "bad" ? r.records.filter((x) => x.bad > 0) : r.records;
  $("#grid-note").textContent = t.gridNote(rows.length, r.total);
  if (!rows.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.gridEmpty;
    box.appendChild(p);
    return;
  }
  const head = document.createElement("div");
  head.className = "gmap gmap--head";
  const corner = document.createElement("span");
  corner.className = "gmap__label";
  corner.textContent = EN ? "Row" : "행";
  head.appendChild(corner);
  for (const s of SIGNALS) {
    const c = document.createElement("span");
    c.className = "gmap__col";
    c.textContent = signalName(s.key);
    head.appendChild(c);
  }
  const num = document.createElement("span");
  num.className = "gmap__num";
  num.textContent = EN ? "Issues" : "문제";
  head.appendChild(num);
  box.appendChild(head);

  for (const rec of rows) {
    const row = document.createElement("div");
    row.className = "gmap";
    const label = document.createElement("span");
    label.className = "gmap__label";
    label.textContent = `${rec.row}${rec.id ? ` · ${rec.id}` : ""}`;
    row.appendChild(label);
    for (const s of SIGNALS) {
      const cell = document.createElement("span");
      cell.className = "gmap__cell";
      const on = rec.issues.some((code) => SIGNAL_OF[s.key].includes(code));
      cell.dataset.on = on ? "1" : "0";
      cell.setAttribute("aria-label", `${signalName(s.key)} ${on ? (EN ? "issue" : "문제") : (EN ? "ok" : "정상")}`);
      row.appendChild(cell);
    }
    const n = document.createElement("span");
    n.className = "gmap__num";
    n.dataset.bad = rec.bad > 0 ? "1" : "0";
    n.textContent = String(rec.bad);
    row.appendChild(n);
    box.appendChild(row);
  }
  const legend = $("#grid-legend");
  legend.innerHTML = "";
  const li = document.createElement("li");
  li.textContent = t.gridLegend;
  legend.appendChild(li);
}

function renderFields(r) {
  const box = $("#field-bars");
  box.innerHTML = "";
  $("#field-note").textContent = t.fieldNote(r.fields.length);
  for (const f of r.fields) {
    const row = document.createElement("div");
    row.className = "fbar";
    row.dataset.on = f.problems ? "1" : "0";
    const name = document.createElement("span");
    name.className = "fbar__name";
    name.textContent = fieldName(f.key);
    const track = document.createElement("span");
    track.className = "fbar__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.round((f.filled / Math.max(1, r.total)) * 100)}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "fbar__val";
    val.textContent = f.present ? t.fieldFill(f.filled, r.total) : (EN ? "no column" : "열 없음");
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderKpis(r) {
  $("#k-records").textContent = NF.format(r.total);
  $("#k-fields").textContent = NF.format(r.fields.length);
  $("#k-bad").textContent = NF.format(r.stats.problemRecords);
  $("#k-dup").textContent = NF.format(r.stats.idDup);
  const top = r.findings.slice().sort((a, b) => b.count - a.count)[0];
  $("#k-note").textContent = top ? `${t.kNote(r)} ${t.kNote2(findingTitle(top.code, findingData(top, r)), top.count)}` : t.kNote(r);
}

function renderRecords(r) {
  const tb = $("#record-table tbody");
  tb.innerHTML = "";
  const bad = r.records.filter((x) => x.bad > 0).sort((a, b) => b.high - a.high || b.bad - a.bad || a.row - b.row);
  const list = bad.slice(0, 12);
  if (!list.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = t.recordEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    $("#record-note").textContent = "—";
    return;
  }
  for (const rec of list) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = String(rec.row);
    tr.appendChild(th);
    for (const v of [rec.id || "—", rec.title || "—", rec.date || "—"]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.appendChild(td);
    }
    const num = document.createElement("td");
    num.className = "num";
    num.textContent = String(rec.bad);
    tr.appendChild(num);
    const td = document.createElement("td");
    const wrap = document.createElement("span");
    wrap.className = "chips";
    for (const code of [...new Set(rec.issues)].slice(0, 4)) {
      const chip = document.createElement("span");
      chip.className = "vc-chip";
      chip.dataset.k = rec.issues.some((c) => c === code) ? "orphan" : "";
      chip.textContent = findingTitle(code, { sample: rec.title ? [rec.title] : [], n: 1, label: fieldName("title") });
      wrap.appendChild(chip);
    }
    td.appendChild(wrap);
    tr.appendChild(td);
    tb.appendChild(tr);
  }
  $("#record-note").textContent = t.recordNote(list.length, bad.length);
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = SIGNALS.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[s.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const li = document.createElement("li");
    const data = findingData(f, r);
    li.textContent = `${findingTitle(f.code, data)} — ${findingText(f.code, data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.stats.problems);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-busy").addEventListener("click", () => useSample("busy"));
  $("#sample-busy-2").addEventListener("click", () => useSample("busy"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));
  $("#prefix-input").addEventListener("change", run);
  $("#today-input").addEventListener("change", run);
  $("#scope-select").addEventListener("change", run);

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2").forEach((b) => {
    b.addEventListener("click", () => {
      gridScope = b.dataset.scope;
      $$(".seg2").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderGrid(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Transfer list metadata verdict" : "이관 목록 메타데이터 판정"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("metafit-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("metafit-records.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("busy", false);

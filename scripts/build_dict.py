#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Metafit 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Metafit — Is this transfer list fit for the schema?",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "Is this transfer list fit for the schema?",
        "og:description": "Paste a records transfer list and Metafit checks eight signals — required fields, identifiers, dates, titles, access reasons, retention, language and text, duplicates — and names the problem rows. The list never leaves the browser.",
        "twitter:title": "Metafit — Is this transfer list fit for the schema?",
        "twitter:description": "Eight signals on a transfer list, row by row. In the browser only.",
        "description": "Paste a records transfer list (metadata CSV) and Metafit checks eight signals — required fields, identifier form and duplicates, dates, titles, access and reason, retention, language and text, duplicate records — and names the problem rows. The list never leaves the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Metafit 홈": "Metafit home",
    "이관 목록 규격 판정": "Transfer list schema check",
    "주요 섹션": "Main sections",
    "목록": "List",
    "판정": "Verdict",
    "격자": "Grid",
    "레코드": "Records",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "목록 넣기로 바로 가기": "Skip to the list input",
    # ── 히어로 ──────────────────────────────────────────────────
    "이관 목록이": "Is this transfer list",
    "규격에 맞는가": "fit for the schema",
    "이관 목록이 규격에 맞는가": "Is this transfer list<br>fit for the schema?",
    "이관할 기록물 목록을 그대로 넣으면 레코드마다 여덟 신호 — 필수 요소, 식별번호 형식과 중복, 생산일자, 제목, 공개여부와 사유, 보존기간, 언어와 문자, 중복 레코드 — 를 견주어 문제 레코드를 행 번호와 함께 가려냅니다. 고칠 자리는 셋으로 줄여 주고, 목록은 저장되지도 전송되지도 않습니다.":
        "Paste the transfer list as it is and Metafit weighs every record against eight signals — required fields, identifier form and duplicates, production dates, titles, access and its reason, retention, language and text, and duplicate records — then names the problem rows. It narrows the repairs to three, and the list is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 목록 넣기": "Try my own list",
    "판정 규칙": "Verdict rules",
    "판정 신호": "signals",
    "점검 필드": "fields",
    "점 만점": "points",
    "전송": "sent",
    # ── 표본 카드 ────────────────────────────────────────────────
    "표본 이관 목록 판정 요약": "Sample transfer list verdict summary",
    "표본 · 한빛기록원 2026 이관": "Sample · Hanbit Archives, 2026 transfer",
    "49레코드 · 필드 9": "49 records · 9 fields",
    "문제 레코드 28": "28 problem records",
    "여덟 신호 가운데 넷": "Four of the eight signals",
    "필수 요소": "Required",
    "식별번호": "Identifier",
    "생산일자": "Dates",
    "제목": "Titles",
    "행": "Row",
    "문제": "Issues",
    "중복 레코드": "Duplicates",
    "필수 누락": "Missing required",
    "중복 번호": "Duplicate IDs",
    "미래 날짜": "Future dates",
    # ── 01 입력 ─────────────────────────────────────────────────
    "01 — 목록": "01 — List",
    "이관 목록을 그대로 넣으세요": "Paste the transfer list as it is",
    "한 행이 한 레코드입니다. 머리글 이름으로 열을 찾으므로 순서는 상관없습니다. 쉼표·탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 목록은 저장되지도 전송되지도 않습니다.":
        "One row is one record. Columns are found by header name, so the order does not matter. Commas and tabs are both read, and a table copied from a spreadsheet pastes fine. The list is neither stored nor sent.",
    "이관 목록": "Transfer list",
    "목록 파일 고르기": "Choose a list file",
    "표본 — 손볼 곳이 많은 목록": "Sample — a list with much to fix",
    "표본 — 규격에 맞는 목록": "Sample — a list that fits",
    "판정하기": "Judge",
    "비우기": "Clear",
    "기관 접두어": "Institution prefix",
    "기준일": "Reference day",
    "기준일 뒤 날짜를 표시": "Flag dates after the reference day",
    "표시하지 않음": "Do not flag",
    "머리글": "Header",
    "기록물번호, 제목, 생산자, 생산일자, 보존기간, 공개여부, 공개사유, 언어, 매체":
        "Identifier, Title, Creator, Date, Retention, Access, Reason, Language, Medium",
    "— 식별번호는": "— an identifier is expected as",
    "꼴을 기대합니다. 기관 접두어가 다르면 낮은 지적으로 남깁니다.":
        "When the prefix belongs to another institution it is kept as a low finding.",
    # ── 02 판정 ─────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "어느 레코드부터 고칠까": "Which record to fix first",
    "점수는 여덟 신호의 합입니다. 점수와 별도로, 이 목록만으로는 판정할 수 없는 것(내용의 정확성, 실제 기록물과 목록의 일치)을 늘 함께 적습니다.":
        "The score is the sum of eight signals. Apart from the score, the tool always states what this list alone cannot settle: whether the content is right and whether the list matches the records themselves.",
    "규격 정합 점수": "Schema fit score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "여덟 신호": "Eight signals",
    "발견한 것": "What was found",
    "전체": "All",
    "심각도 필터": "Severity filter",
    # ── 03 격자 ─────────────────────────────────────────────────
    "03 — 격자": "03 — Grid",
    "레코드마다 어느 신호가 어긋났나": "Which signal went wrong, record by record",
    "한 줄이 한 레코드, 한 칸이 한 신호입니다. 칸이 차 있으면 그 신호에서 문제가 나온 레코드이고, 오른쪽 숫자는 그 레코드에서 나온 문제 수입니다. 문제가 있는 레코드만 골라 볼 수 있습니다.":
        "One line is one record, one cell is one signal. A filled cell marks a record with a problem in that signal, and the number at the right is that record's problem count. You can narrow the view to problem records.",
    "신호 격자": "Signal grid",
    "전체 레코드": "All records",
    "문제 레코드만": "Problem records only",
    "격자 범위": "Grid scope",
    "필드 채움": "Field fill",
    "한눈에": "At a glance",
    "이 목록으로 아는 것": "What this list tells",
    "필드": "fields",
    "문제 레코드": "Problem records",
    # ── 04 레코드 ───────────────────────────────────────────────
    "04 — 레코드": "04 — Records",
    "행 번호와 함께 남긴다": "Left with the row number",
    "고칠 레코드를 스프레드시트 행 번호로 가리킵니다. 같은 번호가 둘이면 어느 쪽이 원본인지 사람이 정해야 하고, 이 도구는 둘 다 표시합니다.":
        "Records to fix are pointed at by spreadsheet row number. When two records share a number, a person must decide which is the original; this tool shows both.",
    "문제 수": "Issues",
    # ── 05 할 일 ────────────────────────────────────────────────
    "05 — 할 일": "05 — To do",
    "이번 주에 할 세 가지": "Three things to do this week",
    "점수를 가장 많이 잃은 신호부터 정합니다. 고친 뒤 같은 목록을 다시 넣어 점수가 어떻게 움직이는지 남기세요.":
        "Start with the signal that lost the most points. After fixing, put the same list back in and record how the score moved.",
    "확인 목록": "Check list",
    # ── 06 보고서 ───────────────────────────────────────────────
    "06 — 보고서": "06 — Report",
    "숫자에 조건을 붙여": "A number with its conditions",
    "문장마다 그 숫자가 나온 조건(레코드 수·기준일·접두어·규칙 버전)을 함께 적습니다. 이 보고서는 기록물의 내용을 판정하지 않고, 목록에서 확인할 자리만 남깁니다.":
        "Every sentence carries the conditions it came from — record count, reference day, prefix and rule version. This report does not judge the content of the records; it leaves the places to check in the list.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 07 규칙 ─────────────────────────────────────────────────
    "07 — 규칙": "07 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
    "규격과 내용을 가른다": "Form, not content",
    "이 도구는 목록의 형식만 봅니다 — 필수 칸이 찼는지, 번호가 정해진 꼴인지, 날짜가 달력에 있는지, 비공개에 사유가 붙었는지. 기록물의 내용이 제목과 맞는지, 실제 기록물과 목록이 같은지는 보지 못하며 그 사실을 보고서에 적습니다.":
        "This tool reads the form of the list only — whether the required cells are filled, whether the number is in the expected shape, whether the date is on the calendar, whether a restricted record carries a reason. It cannot see whether the content matches the title or whether the list matches the records themselves, and the report says so.",
    "기준값은 이 도구의 것": "These limits are the tool's own",
    "식별번호 꼴(접두어-연도-일련번호), 제목 6자 이상, 공개 사유 코드 여덟 가지, 중복 레코드 판정(제목·생산자·날짜·보존기간이 모두 같음)은 법령이 아니라 이 도구가 정한 실무 기준입니다. 기관 규격이 다르면 그 규격에 맞춰 읽으세요.":
        "The identifier shape (prefix-year-serial), a minimum title of six characters, eight reason codes, and the duplicate test (same title, creator, date and retention) are working rules of this tool, not statute. Read the list against your own institution's schema where it differs.",
    "목록은 남지 않는다": "The list does not stay",
    "붙여넣은 목록은 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관의 가상 기록물입니다.":
        "A pasted list is read inside the browser only, and nothing is stored when the verdict is done. The report and CSV are made only when the visitor saves them. Every sample is a fictional record of a fictional institution.",
    "레코드가 10건보다 적으면 한 건의 무게가 커져 점수가 크게 움직입니다. 공개여부 칸이 없으면 사유도 판정하지 않고, 필수 칸이 통째로 없으면 그 사실을 높은 지적으로 남깁니다. 제목의 뜻, 기록물의 실제 상태, 내용의 정확성은 이 도구가 보지 못합니다.":
        "With fewer than ten records one record weighs more and the score moves sharply. Without an access column the reason is not judged either, and a required column missing entirely is kept as a high finding. The meaning of a title, the physical state of the records and the accuracy of their content are not seen here.",
    # ── 바닥글 ──────────────────────────────────────────────────
    "이관 목록의 메타데이터를 여덟 신호로 점검해 문제 레코드를 행 번호와 함께 가려내는 정적 페이지입니다. 목록을 저장하거나 어디로 보내지 않습니다.":
        "A static page that checks transfer-list metadata against eight signals and names the problem records with their row numbers. It neither stores nor sends the list.",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "Guide",
    "MIT 라이선스": "MIT licence",
    "판정 기준": "Verdict rules",
    "만든 사람": "Made by",
    "바닥글 링크": "Footer links",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)":
        "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 목록을 셉니다. JavaScript를 켜 주세요.":
        "This tool counts the list in your browser. Please turn on JavaScript.",
}


def main() -> None:
    out = ROOT / "data" / "i18n-ko-en.json"
    out.write_text(json.dumps(DICT, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(DICT)} keys → {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

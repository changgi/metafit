#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표본 이관 목록 두 벌을 만든다 — 손볼 곳이 많은 목록 / 규격에 맞는 목록.

같은 레코드를 한국어·영어 값으로 두 번 쓴다(판정은 언어와 무관하게 같다).
기관·부서·기록물은 모두 가상(한빛기록원)이며, 난수는 고정 시드라 다시 돌려도 같다.

실행: python3 scripts/build_samples.py
"""
from __future__ import annotations

import csv
import io
import json
import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

KO_HEAD = ["기록물번호", "제목", "생산자", "생산일자", "보존기간", "공개여부", "공개사유", "언어", "매체"]
EN_HEAD = ["Identifier", "Title", "Creator", "Date", "Retention", "Access", "Reason", "Language", "Medium"]

# (id, 제목, 생산자, 생산일자, 보존기간, 공개여부, 공개사유, 언어, 매체)
BUSY_KO = [
    ("HB-2026-0101", "2026년 기록관리 교육 운영 계획", "기록기획과", "2026-01-15", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0102", "2026년 기록관리 교육 결과 보고", "기록기획과", "2026-02-20", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0103", "기록물 정수점검 계획(상반기)", "보존관리과", "2026-02-03", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0104", "기록물 정수점검 결과(상반기)", "보존관리과", "2026-03-30", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0105", "서고 환경 측정 일지 1분기", "보존관리과", "2026-04-02", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0106", "서고 환경 측정 일지 2분기", "보존관리과", "2026-07-02", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0107", "전자기록 이관 협의 결과 보고", "기록정보화과", "2026-04-18", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0108", "이관 목록 검수 조서(1차)", "기록정보화과", "2026-05-07", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0109", "이관 목록 검수 조서(2차)", "기록정보화과", "2026-06-11", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0110", "보존기간 재분류 심의 결과", "기록평가과", "2026-06-25", "영구", "공개", "", "ko", "문서"),
    ("HB-2026-0111", "폐기 대상 기록물 목록", "기록평가과", "2026-07-14", "영구", "비공개", "개인정보", "ko", "문서"),
    ("HB-2026-0112", "열람 신청 처리 대장 상반기", "기록서비스과", "2026-07-01", "5년", "부분공개", "법령상 비밀", "ko", "대장"),
    ("HB-2026-0113", "대출·반납 대장 상반기", "기록서비스과", "2026-07-01", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0114", "기록관리 전문교육 이수 현황", "기록기획과", "2026-07-22", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0115", "2027년 기록관리 교육 계획(안)", "기록기획과", "2026-08-19", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0116", "서고 출입 기록 대장", "", "2026-08-25", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0117", "정수점검 보완 계획", "보존관리과", "", "5년", "공개", "", "ko", "문서"),
    ("", "보존환경 개선 요구서", "보존관리과", "2026-09-02", "10년", "공개", "", "ko", "문서"),
    ("HB2026-0120", "이관 대장 이관본", "기록정보화과", "2026-09-08", "10년", "공개", "", "ko", "대장"),
    ("HB-26-0121", "검수 체크리스트", "기록정보화과", "2026-09-09", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0102", "2026년 기록관리 교육 결과 보고(수정)", "기록기획과", "2026-02-20", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0122", "서가 배치 변경 결과", "보존관리과", "2026.03.05", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0123", "보존상자 교체 목록", "보존관리과", "2026/03/06", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0124", "습도 조절기 점검 결과", "보존관리과", "2026-02-30", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0125", "차년도 서고 관리 계획", "보존관리과", "2027-03-02", "5년", "공개", "", "ko", "문서"),
    ("HB-2025-0126", "전자기록 포맷 점검 결과", "기록정보화과", "2026-09-01", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0127", "정리", "기록정보화과", "2026-09-15", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0128", "검수", "기록정보화과", "2026-09-16", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0129", "이관 목록 검수 조서(1차)", "기록정보화과", "2026-09-18", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0130", "제한 공개 기록물 목록", "기록서비스과", "2026-09-22", "10년", "대외비", "", "ko", "문서"),
    ("HB-2026-0131", "내부 감사 기록", "기록평가과", "2026-09-23", "10년", "비공개", "", "ko", "문서"),
    ("HB-2026-0132", "개인정보 포함 기록물 대장", "기록서비스과", "2026-09-24", "5년", "공개", "개인정보", "ko", "대장"),
    ("HB-2026-0133", "내부 방침 기록", "기록평가과", "2026-09-25", "10년", "비공개", "내부 방침", "ko", "문서"),
    ("HB-2026-0134", "처리과 폐기 목록", "기록평가과", "2026-09-26", "미정", "공개", "", "ko", "문서"),
    ("HB-2026-0135", "처리과 이관 목록", "기록평가과", "2026-09-27", "10年", "공개", "", "ko", "문서"),
    ("HB-2026-0136", "보존 서고 사용 대장", "보존관리과", "2026-09-28", "", "공개", "", "ko", "대장"),
    ("HB-2026-0137", "다국어 기록물 목록", "기록정보화과", "2026-09-29", "5년", "공개", "", "KOR", "문서"),
    ("HB-2026-0138", "2026ë…„ ê¸°ë¡ì‚¬ê´€ë¦¬ í™•ì¸", "기록기획과", "2026-09-30", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0139", "ê¸°ë¡±ê¸°íšë³¸", "ê¸°ë¡±ê¸°íšë³¸", "2026-10-01", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0140", "기록물 정수점검 계획(상반기)", "보존관리과", "2026-02-03", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0141", "서고 출입 기록 대장 ", "보존관리과", "2026-10-02", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0142", "2026년 기록관리 업무 계획 수립을 위한 부서별 의견 수렴 및 조정 결과와 향후 추진 일정, 교육 운영 방향, 서고 공간 확보 계획, 전자기록 이관 일정, 보존환경 점검 결과를 함께 정리하고 부서장 검토 의견을 반영한 내부 검토 보고서 초안", "기록기획과", "2026-10-05", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0143", "보존환경 측정 장비 교체 계획", "보존관리과", "2026-10-06", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0144", "이관 검수 회의 결과", "기록정보화과", "2026-10-07", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0145", "처리과 기록물 정리 현황", "기록평가과", "2026-10-08", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0146", "열람실 운영 결과", "기록서비스과", "2026-10-12", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0147", "보존 매체 점검 결과", "보존관리과", "2026-10-13", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0148", "기록물 생산 현황 통계", "기록기획과", "2026-10-14", "5년", "공개", "", "ko", "문서"),
    ("", "제목 없는 대장", "기록서비스과", "2026-10-15", "5년", "공개", "", "ko", "대장"),
]

BUSY_EN = [
    ("HB-2026-0101", "2026 records management training plan", "Records Planning Division", "2026-01-15", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0102", "2026 records management training report", "Records Planning Division", "2026-02-20", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0103", "Records stock check plan (first half)", "Preservation Division", "2026-02-03", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0104", "Records stock check result (first half)", "Preservation Division", "2026-03-30", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0105", "Storage climate log, first quarter", "Preservation Division", "2026-04-02", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0106", "Storage climate log, second quarter", "Preservation Division", "2026-07-02", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0107", "Electronic records transfer consultation report", "Records IT Division", "2026-04-18", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0108", "Transfer list inspection report (first)", "Records IT Division", "2026-05-07", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0109", "Transfer list inspection report (second)", "Records IT Division", "2026-06-11", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0110", "Retention reclassification review result", "Appraisal Division", "2026-06-25", "permanent", "Public", "", "ko", "Document"),
    ("HB-2026-0111", "Records for destruction list", "Appraisal Division", "2026-07-14", "permanent", "Restricted", "Personal information", "ko", "Document"),
    ("HB-2026-0112", "Access request processing ledger, first half", "Reference Services Division", "2026-07-01", "5 years", "Partial", "Statutory secrecy", "ko", "Ledger"),
    ("HB-2026-0113", "Loan and return ledger, first half", "Reference Services Division", "2026-07-01", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0114", "Professional training completion status", "Records Planning Division", "2026-07-22", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0115", "2027 records management training plan (draft)", "Records Planning Division", "2026-08-19", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0116", "Storage room access ledger", "", "2026-08-25", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0117", "Stock check remedy plan", "Preservation Division", "", "5 years", "Public", "", "ko", "Document"),
    ("", "Preservation environment improvement request", "Preservation Division", "2026-09-02", "10 years", "Public", "", "ko", "Document"),
    ("HB2026-0120", "Transfer ledger, transferred copy", "Records IT Division", "2026-09-08", "10 years", "Public", "", "ko", "Ledger"),
    ("HB-26-0121", "Inspection checklist", "Records IT Division", "2026-09-09", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0102", "2026 records management training report (revised)", "Records Planning Division", "2026-02-20", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0122", "Shelf relocation result", "Preservation Division", "2026.03.05", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0123", "Storage box replacement list", "Preservation Division", "2026/03/06", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0124", "Dehumidifier inspection result", "Preservation Division", "2026-02-30", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0125", "Next year storage management plan", "Preservation Division", "2027-03-02", "5 years", "Public", "", "ko", "Document"),
    ("HB-2025-0126", "Electronic records format inspection result", "Records IT Division", "2026-09-01", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0127", "Sort", "Records IT Division", "2026-09-15", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0128", "Check", "Records IT Division", "2026-09-16", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0129", "Transfer list inspection report (first)", "Records IT Division", "2026-09-18", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0130", "Restricted records list", "Reference Services Division", "2026-09-22", "10 years", "Confidential", "", "ko", "Document"),
    ("HB-2026-0131", "Internal audit records", "Appraisal Division", "2026-09-23", "10 years", "Restricted", "", "ko", "Document"),
    ("HB-2026-0132", "Personal data records ledger", "Reference Services Division", "2026-09-24", "5 years", "Public", "Personal information", "ko", "Ledger"),
    ("HB-2026-0133", "Internal policy records", "Appraisal Division", "2026-09-25", "10 years", "Restricted", "Internal policy", "ko", "Document"),
    ("HB-2026-0134", "Unit destruction list", "Appraisal Division", "2026-09-26", "undecided", "Public", "", "ko", "Document"),
    ("HB-2026-0135", "Unit transfer list", "Appraisal Division", "2026-09-27", "10年", "Public", "", "ko", "Document"),
    ("HB-2026-0136", "Storage room use ledger", "Preservation Division", "2026-09-28", "", "Public", "", "ko", "Ledger"),
    ("HB-2026-0137", "Multilingual records list", "Records IT Division", "2026-09-29", "5 years", "Public", "", "KOR", "Document"),
    ("HB-2026-0138", "2026ë…„ ê¸°ë¡ì‚¬ê´€ë¦¬ í™•ì¸", "Records Planning Division", "2026-09-30", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0139", "ê¸°ë¡±ê¸°íšë³¸", "ê¸°ë¡±ê¸°íšë³¸", "2026-10-01", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0140", "Records stock check plan (first half)", "Preservation Division", "2026-02-03", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0141", "Storage room access ledger ", "Preservation Division", "2026-10-02", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0142", "Internal draft report on collecting and reconciling division comments for the 2026 records management work plan, with the schedule ahead", "Records Planning Division", "2026-10-05", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0143", "Climate monitoring equipment replacement plan", "Preservation Division", "2026-10-06", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0144", "Transfer inspection meeting result", "Records IT Division", "2026-10-07", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0145", "Unit records arrangement status", "Appraisal Division", "2026-10-08", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0146", "Reading room operation result", "Reference Services Division", "2026-10-12", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0147", "Preservation media inspection result", "Preservation Division", "2026-10-13", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0148", "Records production statistics", "Records Planning Division", "2026-10-14", "5 years", "Public", "", "ko", "Document"),
    ("", "Untitled ledger", "Reference Services Division", "2026-10-15", "5 years", "Public", "", "ko", "Ledger"),
]

CLEAN_KO = [
    ("HB-2026-0201", "2026년 기록관리 교육 운영 계획", "기록기획과", "2026-01-12", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0202", "기록관리 교육 수요 조사 결과", "기록기획과", "2026-01-26", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0203", "기록물 정수점검 계획(상반기)", "보존관리과", "2026-02-02", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0204", "서고 환경 측정 일지 1분기", "보존관리과", "2026-04-01", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0205", "정수점검 결과 보고(상반기)", "보존관리과", "2026-04-10", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0206", "전자기록 이관 협의 결과", "기록정보화과", "2026-04-21", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0207", "이관 목록 검수 조서(1차)", "기록정보화과", "2026-05-08", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0208", "이관 목록 검수 조서(2차)", "기록정보화과", "2026-06-12", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0209", "보존기간 재분류 심의 결과", "기록평가과", "2026-06-26", "영구", "공개", "", "ko", "문서"),
    ("HB-2026-0210", "폐기 대상 기록물 목록", "기록평가과", "2026-07-15", "영구", "비공개", "개인정보", "ko", "문서"),
    ("HB-2026-0211", "열람 신청 처리 대장 상반기", "기록서비스과", "2026-07-02", "5년", "부분공개", "법령상 비밀", "ko", "대장"),
    ("HB-2026-0212", "대출·반납 대장 상반기", "기록서비스과", "2026-07-02", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0213", "기록관리 전문교육 이수 현황", "기록기획과", "2026-07-23", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0214", "2027년 기록관리 교육 계획(안)", "기록기획과", "2026-08-20", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0215", "서고 출입 기록 대장", "보존관리과", "2026-08-26", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0216", "보존환경 개선 요구서", "보존관리과", "2026-09-03", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0217", "서가 배치 변경 결과", "보존관리과", "2026-09-11", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0218", "보존상자 교체 목록", "보존관리과", "2026-09-17", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0219", "습도 조절기 점검 결과", "보존관리과", "2026-09-24", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0220", "전자기록 포맷 점검 결과", "기록정보화과", "2026-10-01", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0221", "정리 상태 확인 결과", "기록정보화과", "2026-10-06", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0222", "검수 기준표 개정", "기록정보화과", "2026-10-09", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0223", "제한 공개 기록물 목록", "기록서비스과", "2026-10-13", "10년", "비공개", "개인정보", "ko", "문서"),
    ("HB-2026-0224", "내부 감사 기록", "기록평가과", "2026-10-16", "10년", "비공개", "법령상 비밀", "ko", "문서"),
    ("HB-2026-0225", "처리과 폐기 목록", "기록평가과", "2026-10-20", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0226", "보존 서고 사용 대장", "보존관리과", "2026-10-22", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0227", "다국어 기록물 목록", "기록정보화과", "2026-10-27", "5년", "공개", "", "ko/en", "문서"),
    ("HB-2026-0228", "보존환경 측정 장비 교체 계획", "보존관리과", "2026-11-03", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0229", "이관 검수 회의 결과", "기록정보화과", "2026-11-06", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0230", "처리과 기록물 정리 현황", "기록평가과", "2026-11-10", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0231", "열람실 운영 결과", "기록서비스과", "2026-11-13", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0232", "보존 매체 점검 결과", "보존관리과", "2026-11-17", "10년", "공개", "", "ko", "문서"),
    ("HB-2026-0233", "기록물 생산 현황 통계", "기록기획과", "2026-11-20", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0234", "서고 환경 측정 일지 4분기", "보존관리과", "2026-11-24", "5년", "공개", "", "ko", "대장"),
    ("HB-2026-0235", "기록관리 교육 결과 보고", "기록기획과", "2026-11-27", "5년", "공개", "", "ko", "문서"),
    ("HB-2026-0236", "이관 목록 최종 검수 조서", "기록정보화과", "2026-12-01", "10년", "공개", "", "ko", "문서"),
]

CLEAN_EN = [
    ("HB-2026-0201", "2026 records management training plan", "Records Planning Division", "2026-01-12", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0202", "Training demand survey result", "Records Planning Division", "2026-01-26", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0203", "Records stock check plan (first half)", "Preservation Division", "2026-02-02", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0204", "Storage climate log, first quarter", "Preservation Division", "2026-04-01", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0205", "Stock check result (first half)", "Preservation Division", "2026-04-10", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0206", "Electronic records transfer consultation result", "Records IT Division", "2026-04-21", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0207", "Transfer list inspection report (first)", "Records IT Division", "2026-05-08", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0208", "Transfer list inspection report (second)", "Records IT Division", "2026-06-12", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0209", "Retention reclassification review result", "Appraisal Division", "2026-06-26", "permanent", "Public", "", "ko", "Document"),
    ("HB-2026-0210", "Records for destruction list", "Appraisal Division", "2026-07-15", "permanent", "Restricted", "Personal information", "ko", "Document"),
    ("HB-2026-0211", "Access request processing ledger, first half", "Reference Services Division", "2026-07-02", "5 years", "Partial", "Statutory secrecy", "ko", "Ledger"),
    ("HB-2026-0212", "Loan and return ledger, first half", "Reference Services Division", "2026-07-02", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0213", "Professional training completion status", "Records Planning Division", "2026-07-23", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0214", "2027 records management training plan (draft)", "Records Planning Division", "2026-08-20", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0215", "Storage room access ledger", "Preservation Division", "2026-08-26", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0216", "Preservation environment improvement request", "Preservation Division", "2026-09-03", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0217", "Shelf relocation result", "Preservation Division", "2026-09-11", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0218", "Storage box replacement list", "Preservation Division", "2026-09-17", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0219", "Dehumidifier inspection result", "Preservation Division", "2026-09-24", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0220", "Electronic records format inspection result", "Records IT Division", "2026-10-01", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0221", "Arrangement status check result", "Records IT Division", "2026-10-06", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0222", "Inspection criteria revision", "Records IT Division", "2026-10-09", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0223", "Restricted records list", "Reference Services Division", "2026-10-13", "10 years", "Restricted", "Personal information", "ko", "Document"),
    ("HB-2026-0224", "Internal audit records", "Appraisal Division", "2026-10-16", "10 years", "Restricted", "Statutory secrecy", "ko", "Document"),
    ("HB-2026-0225", "Unit destruction list", "Appraisal Division", "2026-10-20", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0226", "Storage room use ledger", "Preservation Division", "2026-10-22", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0227", "Multilingual records list", "Records IT Division", "2026-10-27", "5 years", "Public", "", "ko/en", "Document"),
    ("HB-2026-0228", "Climate monitoring equipment replacement plan", "Preservation Division", "2026-11-03", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0229", "Transfer inspection meeting result", "Records IT Division", "2026-11-06", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0230", "Unit records arrangement status", "Appraisal Division", "2026-11-10", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0231", "Reading room operation result", "Reference Services Division", "2026-11-13", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0232", "Preservation media inspection result", "Preservation Division", "2026-11-17", "10 years", "Public", "", "ko", "Document"),
    ("HB-2026-0233", "Records production statistics", "Records Planning Division", "2026-11-20", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0234", "Storage climate log, fourth quarter", "Preservation Division", "2026-11-24", "5 years", "Public", "", "ko", "Ledger"),
    ("HB-2026-0235", "Records training result report", "Records Planning Division", "2026-11-27", "5 years", "Public", "", "ko", "Document"),
    ("HB-2026-0236", "Final transfer list inspection report", "Records IT Division", "2026-12-01", "10 years", "Public", "", "ko", "Document"),
]


def write_csv(path: pathlib.Path, head, rows) -> None:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(head)
    for r in rows:
        w.writerow(r)
    path.write_text("\ufeff" + buf.getvalue(), encoding="utf-8")


def main() -> None:
    write_csv(DATA / "sample-busy-ko.csv", KO_HEAD, BUSY_KO)
    write_csv(DATA / "sample-busy-en.csv", EN_HEAD, BUSY_EN)
    write_csv(DATA / "sample-clean-ko.csv", KO_HEAD, CLEAN_KO)
    write_csv(DATA / "sample-clean-en.csv", EN_HEAD, CLEAN_EN)

    js = ["/*! 표본 — 모두 가상 기관(한빛기록원)·가상 기록물. 언어별 머리글·값만 다르고 구조는 같다. */"]
    for name, path in [
        ("SAMPLE_BUSY_KO", "sample-busy-ko.csv"),
        ("SAMPLE_CLEAN_KO", "sample-clean-ko.csv"),
        ("SAMPLE_BUSY_EN", "sample-busy-en.csv"),
        ("SAMPLE_CLEAN_EN", "sample-clean-en.csv"),
    ]:
        text = (DATA / path).read_text(encoding="utf-8")
        js.append(f"export const {name} = {json.dumps(text, ensure_ascii=False)};")
    js.append("""
export function sample(kind, lang = 'ko') {
  const en = lang === 'en';
  if (kind === 'clean') return en ? SAMPLE_CLEAN_EN : SAMPLE_CLEAN_KO;
  return en ? SAMPLE_BUSY_EN : SAMPLE_BUSY_KO;
}
""")
    (DATA / "samples.js").write_text("\n".join(js), encoding="utf-8")
    print(f"busy {len(BUSY_KO)}행 · clean {len(CLEAN_KO)}행 → data/*.csv, data/samples.js")


if __name__ == "__main__":
    main()

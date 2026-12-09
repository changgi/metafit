#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Metafit 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 242, 233)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (215, 210, 196)
NAVY = (34, 48, 77)
SIGNAL = (161, 63, 38)
GREEN = (47, 93, 82)
CELL = (240, 236, 224)
CELL_BAD = (247, 230, 224)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


def icons() -> None:
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Metafit">\n'
        '<rect width="64" height="64" rx="13" fill="#22304d"/>\n'
        '<g fill="#cfdcd2">\n'
        '<rect x="12" y="13" width="10" height="10" rx="2"/><rect x="27" y="13" width="10" height="10" rx="2"/><rect x="42" y="13" width="10" height="10" rx="2"/>\n'
        '<rect x="12" y="27" width="10" height="10" rx="2"/><rect x="42" y="27" width="10" height="10" rx="2"/>\n'
        '<rect x="12" y="41" width="10" height="10" rx="2"/><rect x="27" y="41" width="10" height="10" rx="2"/>\n'
        '</g>\n'
        '<rect x="27" y="27" width="10" height="10" rx="2" fill="#c45c3a"/>\n'
        '<rect x="42" y="41" width="10" height="10" rx="2" fill="#3f7a66"/>\n'
        "</svg>\n"
    )
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        s = size / 64
        cells = [(12, 13), (27, 13), (42, 13), (12, 27), (42, 27), (12, 41), (27, 41)]
        for x, y in cells:
            d.rounded_rectangle([x * s, y * s, (x + 10) * s, (y + 10) * s], radius=max(1, int(2 * s)), fill=(207, 220, 210))
        d.rounded_rectangle([27 * s, 27 * s, 37 * s, 37 * s], radius=max(1, int(2 * s)), fill=(196, 92, 58))
        d.rounded_rectangle([42 * s, 41 * s, 52 * s, 51 * s], radius=max(1, int(2 * s)), fill=(63, 122, 102))
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 224), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 224), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    for x, y in [(74, 64), (89, 64), (104, 64), (74, 79), (104, 79), (74, 94), (89, 94)]:
        d.rounded_rectangle([x, y, x + 10, y + 10], radius=2, fill=(207, 220, 210))
    d.rounded_rectangle([89, 79, 99, 89], radius=2, fill=(196, 92, 58))
    d.rounded_rectangle([104, 94, 114, 104], radius=2, fill=(63, 122, 102))
    d.text((136, 58), "Metafit", font=serif_b(40), fill=INK)
    d.text((138, 104), "이관 목록 규격 판정 · transfer list schema", font=sans(19), fill=MUT)

    d.text((64, 168), "이관 목록이", font=serif_b(54), fill=INK)
    d.text((64, 236), "규격에 맞는가", font=serif_b(54), fill=INK)
    d.text((64, 326), "레코드마다 여덟 신호 — 필수 요소, 식별번호, 날짜, 제목,", font=sans(23), fill=INK2)
    d.text((64, 362), "공개사유, 보존기간, 언어, 중복. 목록은 전송되지 않습니다.", font=sans(23), fill=INK2)

    d.rounded_rectangle([748, 130, 1140, 512], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((776, 154), "표본 · 한빛기록원 2026 이관", font=sans_b(19), fill=INK)
    d.rounded_rectangle([776, 190, 852, 268], radius=12, fill=(248, 231, 224), outline=SIGNAL, width=2)
    d.text((798, 208), "D", font=serif_b(40), fill=SIGNAL)
    d.text((872, 198), "61.8", font=serif_b(54), fill=NAVY)
    d.text((1002, 228), "/ 100", font=mono(22), fill=FAINT)

    # 8신호 × 7레코드 격자 (문제 칸만 붉게)
    bad = {
        0: {0, 3}, 1: {1}, 2: {0, 4, 6}, 3: {2, 5}, 4: {1, 3, 6}, 5: {0, 2}, 6: {4, 5}, 7: {3},
    }
    x0, y0, cw, ch, gap = 776, 296, 33, 22, 6
    for r in range(7):
        for c in range(8):
            x = x0 + c * (cw + gap)
            y = y0 + r * (ch + 4)
            on = r in bad.get(c, set())
            d.rounded_rectangle([x, y, x + cw, y + ch], radius=4, fill=CELL_BAD if on else CELL, outline=(227, 221, 205))
            if on:
                d.ellipse([x + cw // 2 - 4, y + ch // 2 - 4, x + cw // 2 + 4, y + ch // 2 + 4], fill=SIGNAL)
    d.text((776, 476), "문제 레코드 28 · 필수 누락 3 · 중복 번호 1", font=sans(18), fill=MUT)
    d.text((64, 536), "changgi.github.io/metafit · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")

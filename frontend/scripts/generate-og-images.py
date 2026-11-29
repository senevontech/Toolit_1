"""
Generates a 1200x630 social preview image for every tool into public/og/<slug>.jpg.

Run after adding or renaming tools:
    python scripts/generate-og-images.py

(Next 14's built-in `next/og` fails to build on Windows, so the images are pre-generated
and committed instead.) Requires Pillow: pip install pillow
"""
import json
import os
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "og")
W, H = 1200, 630


def find_font(bold):
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/Library/Fonts/Arial Bold.ttf"]
        if bold else
        ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/Library/Fonts/Arial.ttf"]
    )
    for path in candidates:
        if os.path.exists(path):
            return path
    sys.exit("No TrueType font found — install DejaVu or Arial.")


BOLD, REGULAR = find_font(True), find_font(False)


def load_tools():
    """Parse name/slug/description/category/processing out of src/lib/tools.ts."""
    src = open(os.path.join(ROOT, "src", "lib", "tools.ts"), encoding="utf-8").read()
    tools = []
    for block in re.findall(r"\{\s*name:.*?\n\s*\}", src, re.S):
        get = lambda key: (re.search(rf'{key}:\s*"((?:[^"\\]|\\.)*)"', block) or [None, ""])[1]
        tools.append({
            "name": json.loads(f'"{get("name")}"'),
            "slug": get("slug"),
            "description": json.loads(f'"{get("description")}"'),
            "category": get("category"),
            "server": 'processing: "server"' in block,
        })
    return [t for t in tools if t["slug"]]


def wrap(draw, text, font, width):
    lines, line = [], ""
    for word in text.split():
        test = f"{line} {word}".strip()
        if draw.textlength(test, font=font) <= width:
            line = test
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def gradient():
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            t = (x / W) * 0.6 + (y / H) * 0.4
            px[x, y] = (int(11 + 31 * t), int(11 + 11 * t), int(12 + 0 * t))
    return img


BG = gradient()
LOGO = Image.open(os.path.join(ROOT, "public", "favicon.png")).convert("RGBA").resize((56, 56), Image.LANCZOS)


def render(tool):
    img = BG.copy()
    d = ImageDraw.Draw(img)
    # brand row
    img.paste(LOGO, (80, 70), LOGO)
    d.text((156, 76), "TOOLMITRA", font=ImageFont.truetype(BOLD, 38), fill=(245, 245, 245))
    # category
    d.text((80, 190), tool["category"].upper(), font=ImageFont.truetype(BOLD, 26), fill=(249, 115, 22))
    # title (shrink to fit two lines)
    size = 84
    while True:
        title_font = ImageFont.truetype(BOLD, size)
        lines = wrap(d, tool["name"], title_font, W - 160)
        if len(lines) <= 2 or size <= 52:
            break
        size -= 6
    y = 232
    for line in lines[:2]:
        d.text((80, y), line, font=title_font, fill=(250, 250, 250))
        y += int(size * 1.1)
    # description
    desc_font = ImageFont.truetype(REGULAR, 32)
    y += 30
    for line in wrap(d, tool["description"], desc_font, W - 200)[:2]:
        d.text((80, y), line, font=desc_font, fill=(180, 180, 187))
        y += 44
    # badges
    x = 80
    pill_font = ImageFont.truetype(BOLD, 24)
    for label in ["Free", "No sign-up", "Files auto-deleted" if tool["server"] else "Runs in your browser"]:
        w = int(d.textlength(label, font=pill_font)) + 44
        d.rounded_rectangle((x, 530, x + w, 578), radius=24, fill=(40, 40, 44))
        d.text((x + 22, 539), label, font=pill_font, fill=(230, 230, 235))
        x += w + 14
    img.save(os.path.join(OUT, f"{tool['slug']}.jpg"), quality=86, optimize=True, progressive=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    tools = load_tools()
    keep = {f"{t['slug']}.jpg" for t in tools}
    for name in os.listdir(OUT):
        if name.endswith((".png", ".jpg")) and name not in keep:
            os.remove(os.path.join(OUT, name))
    for tool in tools:
        render(tool)
    print(f"Generated {len(tools)} images in public/og/")


if __name__ == "__main__":
    main()

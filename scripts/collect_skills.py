#!/usr/bin/env python3
"""Collect all 13 sects' skills (icons and descriptions) from official TLBB Classic pages."""

import html
import io
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data" / "sects"

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def fetch_bytes(url: str, timeout: int = 20) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def fetch_text(url: str, timeout: int = 20) -> str:
    raw = fetch_bytes(url, timeout=timeout)
    for enc in ("utf-8", "gb18030", "gbk"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="ignore")


def clean_text(s: str) -> str:
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    lines = [re.sub(r"[ \t\r]+", " ", line).strip() for line in s.splitlines()]
    return "\n".join(line for line in lines if line)


def download_icon(url: str, dest_base: Path) -> tuple[str | None, str | None]:
    """Download icon to dest_base.<ext>. Returns (relative_path, error)."""
    if not url:
        return None, "empty url"
    if url.startswith("//"):
        url = "https:" + url
    try:
        data = fetch_bytes(url, timeout=15)
        ext = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
        if ext not in (".png", ".jpg", ".jpeg", ".gif", ".webp"):
            # detect from magic bytes
            if data[:8] == b"\x89PNG\r\n\x1a\n":
                ext = ".png"
            elif data[:2] == b"\xff\xd8":
                ext = ".jpg"
            elif data[:4] == b"GIF8":
                ext = ".gif"
            else:
                ext = ".png"
        dest = dest_base.with_suffix(ext)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        return str(dest.relative_to(ROOT)), None
    except Exception as e:
        return None, str(e)


def parse_classic_sect(sect_id: str, sect_name: str, code: str) -> dict:
    url = f"https://tlhj.changyou.com/data/equip/{code}zd.shtml"
    page = fetch_text(url)
    tables = re.findall(r'<table[^>]*class="[^"]*table_news[^"]*"[^>]*>(.*?)</table>', page, re.S)
    xinfa_list = []
    icon_dir = DATA_DIR / sect_id / "icons" / "skills"
    skill_idx = 0
    broken_icons = []

    for tbl in tables:
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", tbl, re.S)
        if not rows:
            continue
        ths = re.findall(r"<th[^>]*>(.*?)</th>", rows[0], re.S)
        if len(ths) >= 2:
            xinfa_name = clean_text(ths[0])
            xinfa_desc = clean_text(ths[1])
        else:
            xinfa_name = clean_text(ths[0]) if ths else ""
            xinfa_desc = ""

        skills = []
        for row in rows[1:]:
            tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
            if len(tds) < 2:
                continue
            skill_idx += 1
            left, right = tds[0], tds[1]
            img_m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', left, re.I)
            img_url = img_m.group(1).strip() if img_m else ""
            if img_url:
                img_url = urllib.parse.urljoin(url, img_url)
            skill_name = clean_text(left)
            right_clean = clean_text(right)

            summary = ""
            detail = right_clean
            m_sum = re.search(r"简介[：:]\s*(.+?)(?:\n|$)", right_clean)
            if m_sum:
                summary = m_sum.group(1).strip()
            m_det = re.search(r"详细描述[：:]\s*(.+)", right_clean, re.S)
            if m_det:
                detail = m_det.group(1).strip()

            icon_local, err = download_icon(img_url, icon_dir / f"{skill_idx:02d}")
            if err:
                broken_icons.append({"skill": skill_name, "url": img_url, "error": err})

            skills.append({
                "name": skill_name,
                "summary": summary,
                "description": detail,
                "icon_url": img_url,
                "icon_local": icon_local,
            })

        if skills:
            xinfa_list.append({
                "name": xinfa_name,
                "description": xinfa_desc,
                "skills": skills,
            })

    return {
        "sect_id": sect_id,
        "sect_name": sect_name,
        "source_url": url,
        "xinfa": xinfa_list,
        "broken_icons": broken_icons,
    }


def parse_mantuo() -> dict:
    url = "https://tlhj-activity.changyou.com/tlhj/xmp/20220903/public/pc/index.shtml"
    page = fetch_text(url)
    # Xinfa tabs
    navs = re.findall(r'<a[^>]*class="[^"]*page2_nav[^"]*"[^>]*>(.*?)</a>', page, re.S)
    xinfa_names = [clean_text(n) for n in navs]

    # Each vid_box_p2_con corresponds to one xinfa
    blocks = re.findall(
        r'<div class="vid_box_p2_con pr"[^>]*>(.*?)</div>\s*(?=<div class="vid_box_p2_con|</div>\s*</div>\s*</div>)',
        page,
        re.S,
    )
    # Simpler: split by vid_box_p2_con
    parts = page.split('<div class="vid_box_p2_con pr"')[1:]
    icon_dir = DATA_DIR / "mantuo" / "icons" / "skills"
    xinfa_list = []
    broken_icons = []
    skill_idx = 0

    for i, part in enumerate(parts):
        # stop before next section if last
        part = part.split('<div class="page1_con"')[0]
        items = re.findall(
            r'<div class="p2_jn_xq_box_sm">\s*<img[^>]+src="([^"]+)"[^>]*>.*?<h3[^>]*>(.*?)</h3>\s*<p[^>]*>(.*?)</p>',
            part,
            re.S,
        )
        skills = []
        for img_src, sname, sdesc in items:
            skill_idx += 1
            img_url = "https://tlhj-activity.changyou.com" + img_src if img_src.startswith("/") else img_src
            name_clean = clean_text(sname)
            desc_clean = clean_text(sdesc)
            icon_local, err = download_icon(img_url, icon_dir / f"{skill_idx:02d}")
            if err:
                broken_icons.append({"skill": name_clean, "url": img_url, "error": err})
            skills.append({
                "name": name_clean,
                "summary": "",
                "description": desc_clean,
                "icon_url": img_url,
                "icon_local": icon_local,
            })
        if skills:
            xinfa_list.append({
                "name": xinfa_names[i] if i < len(xinfa_names) else f"心法{i+1}",
                "description": "",
                "skills": skills,
            })

    return {
        "sect_id": "mantuo",
        "sect_name": "曼陀山庄",
        "source_url": url,
        "xinfa": xinfa_list,
        "broken_icons": broken_icons,
    }


def parse_erengu() -> dict:
    url = "https://tlhj-activity.changyou.com/tlhj/jezg/20241008/pc/index.shtml"
    page = fetch_text(url)
    # Find xinfa names if any, and list-p1-skill blocks
    # Let's extract all list-p1-skill ul blocks
    nav_m = re.findall(r'<a[^>]*class="[^"]*p1-nav[^"]*"[^>]*>(.*?)</a>', page, re.S)
    # Also check .p1-skill-nav or similar
    if not nav_m:
        idx = page.find("p1-skill-main")
        nav_m = re.findall(r'<li[^>]*>(.*?)</li>', page[max(0, idx-1500):idx], re.S)
    xinfa_names = [clean_text(x) for x in nav_m if clean_text(x)]

    uls = re.findall(r'<ul class="list-p1-skill">(.*?)</ul>', page, re.S)
    icon_dir = DATA_DIR / "erengu" / "icons" / "skills"
    xinfa_list = []
    broken_icons = []
    skill_idx = 0

    for i, ul in enumerate(uls):
        items = re.findall(
            r'<img[^>]+src="([^"]+)"[^>]*/>\s*<b>(.*?)</b>\s*<span>(.*?)</span>',
            ul,
            re.S,
        )
        skills = []
        for img_src, sname, sdesc in items:
            skill_idx += 1
            img_url = "https://tlhj-activity.changyou.com" + img_src if img_src.startswith("/") else img_src
            name_clean = clean_text(sname)
            desc_clean = clean_text(sdesc)
            icon_local, err = download_icon(img_url, icon_dir / f"{skill_idx:02d}")
            if err:
                broken_icons.append({"skill": name_clean, "url": img_url, "error": err})
            skills.append({
                "name": name_clean,
                "summary": "",
                "description": desc_clean,
                "icon_url": img_url,
                "icon_local": icon_local,
            })
        if skills:
            xinfa_list.append({
                "name": xinfa_names[i] if i < len(xinfa_names) else f"心法{i+1}",
                "description": "",
                "skills": skills,
            })

    return {
        "sect_id": "erengu",
        "sect_name": "恶人谷",
        "source_url": url,
        "xinfa": xinfa_list,
        "broken_icons": broken_icons,
    }


def parse_murong() -> dict:
    base = "https://tlhj-activity1.changyou.com/tlhj-ztyq1/20260316/"
    url = base + "index.html"
    page = fetch_text(url)
    css = fetch_text(base + "css/index.css")

    # Parse dia4 section
    dia4_start = page.find('id="dia4"')
    dia4_end = page.find('id="dia5"', dia4_start)
    if dia4_end == -1:
        dia4_end = page.find('dia6-content', dia4_start)
    dia4 = page[dia4_start:dia4_end]

    # Xinfa names from comments or nav
    xinfa_names = re.findall(r'<!--\s*([^\s>]+)\s*-->\s*<div class="items', dia4)
    skill_blocks = re.findall(r'<div class="ul (skill\d+)">(.*?)</div>\s*<div class="skillVideo">', dia4, re.S)

    # Parse CSS positions for .dia4 .dia4-content .ul.skillX .li:nth-of-type(Y) .skillIcon
    sprite_urls = {}
    for m in re.finditer(r'\.dia4 \.dia4-content \.ul \.(skillSp\d+)\s*\{[^}]*url\(([^)]+)\)', css):
        sp_cls, rel = m.group(1), m.group(2).strip("'\"")
        sprite_urls[sp_cls] = urllib.parse.urljoin(base + "css/", rel)

    bg_sizes = {}
    for m in re.finditer(r'\.dia4 \.dia4-content \.ul \.(skillSp\d+)\s*\{[^}]*background-size:\s*(\d+)px\s+(\d+)px', css):
        bg_sizes[m.group(1)] = (int(m.group(2)), int(m.group(3)))

    positions = {}
    for m in re.finditer(r'\.dia4 \.dia4-content \.ul\.(skill\d+) \.li:nth-of-type\((\d+)\) \.skillIcon\s*\{\s*background-position:\s*([-\d]+)px\s+([-\d]+)px', css):
        positions[(m.group(1), int(m.group(2)))] = (int(m.group(3)), int(m.group(4)))

    sprite_cache = {}
    icon_dir = DATA_DIR / "murong" / "icons" / "skills"
    icon_dir.mkdir(parents=True, exist_ok=True)
    xinfa_list = []
    broken_icons = []
    skill_idx = 0

    for i, (sk_cls, block) in enumerate(skill_blocks):
        items = re.findall(
            r'<div class="skillIcon (skillSp\d+)">\s*</div>\s*<div class="skilleTxt">\s*<h3>(.*?)</h3>\s*<p>(.*?)</p>',
            block,
            re.S,
        )
        skills = []
        for j, (sp_cls, sname, sdesc) in enumerate(items, start=1):
            skill_idx += 1
            name_clean = clean_text(sname)
            desc_clean = clean_text(sdesc)
            sp_url = sprite_urls.get(sp_cls, "")
            icon_local = None
            try:
                if sp_url not in sprite_cache:
                    raw = fetch_bytes(sp_url)
                    im = Image.open(io.BytesIO(raw)).convert("RGBA")
                    target_w, target_h = bg_sizes.get(sp_cls, (62, im.height))
                    if im.size != (target_w, target_h):
                        im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
                    sprite_cache[sp_url] = im
                im = sprite_cache[sp_url]
                px, py = positions.get((sk_cls, j), (0, 0))
                x0, y0 = -px, -py
                crop = im.crop((x0, y0, x0 + 62, y0 + 62))
                dest = icon_dir / f"{skill_idx:02d}.png"
                crop.save(dest)
                icon_local = str(dest.relative_to(ROOT))
            except Exception as e:
                broken_icons.append({"skill": name_clean, "url": sp_url, "error": str(e)})

            skills.append({
                "name": name_clean,
                "summary": "",
                "description": desc_clean,
                "icon_url": sp_url,
                "icon_local": icon_local,
            })

        if skills:
            xinfa_list.append({
                "name": xinfa_names[i] if i < len(xinfa_names) else f"心法{i+1}",
                "description": "",
                "skills": skills,
            })

    return {
        "sect_id": "murong",
        "sect_name": "慕容",
        "source_url": url,
        "xinfa": xinfa_list,
        "broken_icons": broken_icons,
    }


def parse_kunlun() -> dict:
    url = "https://tlhj-activity1.changyou.com/tlhj-q3bbyy/20260907/act/tlhj/smkl/20260914/pc/js/tab1.js"
    js = fetch_text(url)
    # Extract skillList array
    m = re.search(r"const skillList = (\[.*?\]);", js, re.S)
    arr_txt = m.group(1)
    # Parse objects in skillList
    entries = re.findall(
        r'\{\s*imgSrc:\s*"([^"]+)",\s*t1:\s*"([^"]+)",\s*t2:\s*"([^"]+)",\s*t3:\s*"([^"]*)",\s*descList:\s*\[(.*?)\]\s*\}',
        arr_txt,
        re.S,
    )
    icon_dir = DATA_DIR / "kunlun" / "icons" / "skills"
    xinfa_map = {}
    broken_icons = []
    for idx, (img_src, t1, t2, t3, desc_raw) in enumerate(entries, start=1):
        img_url = "https://tlhj-activity1.changyou.com" + img_src if img_src.startswith("/") else img_src
        descs = re.findall(r'"((?:[^"\\]|\\.)*)"', desc_raw)
        desc_text = "\n".join(descs)
        icon_local, err = download_icon(img_url, icon_dir / f"{idx:02d}")
        if err:
            broken_icons.append({"skill": t2, "url": img_url, "error": err})
        if t1 not in xinfa_map:
            xinfa_map[t1] = {"name": t1, "description": "", "skills": []}
        xinfa_map[t1]["skills"].append({
            "name": t2,
            "summary": t3,
            "description": desc_text,
            "icon_url": img_url,
            "icon_local": icon_local,
        })

    return {
        "sect_id": "kunlun",
        "sect_name": "昆仑",
        "source_url": "https://tlhj-activity1.changyou.com/tlhj-q3bbyy/20260907/bc25smkl/pc/index.shtml",
        "xinfa": list(xinfa_map.values()),
        "broken_icons": broken_icons,
    }


def main():
    classic = [
        ("emei", "峨嵋", "em"),
        ("gaibang", "丐帮", "gb"),
        ("mingjiao", "明教", "mj"),
        ("shaolin", "少林", "sl"),
        ("tianlong", "天龙", "tl"),
        ("tianshan", "天山", "ts"),
        ("wudang", "武当", "wd"),
        ("xiaoyao", "逍遥", "xy"),
        ("xingxiu", "星宿", "xs"),
    ]

    all_results = []
    for sid, sname, code in classic:
        print(f"Collecting skills for {sname} ({sid})...")
        res = parse_classic_sect(sid, sname, code)
        all_results.append(res)

    for fn, label in [(parse_mantuo, "曼陀山庄"), (parse_erengu, "恶人谷"), (parse_murong, "慕容"), (parse_kunlun, "昆仑")]:
        print(f"Collecting skills for {label}...")
        all_results.append(fn())

    for res in all_results:
        sid = res["sect_id"]
        out_dir = DATA_DIR / sid
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "skills.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
        total_skills = sum(len(x["skills"]) for x in res["xinfa"])
        broken = len(res["broken_icons"])
        print(f"  -> {res['sect_name']}: {len(res['xinfa'])} 心法, {total_skills} 技能, {broken} broken icons")


if __name__ == "__main__":
    main()

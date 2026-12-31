#!/usr/bin/env python3
"""Collect all 13 sects' complete Wudao (武道一~武道四, each with 四重, icons & descriptions)."""

import html
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data" / "sects"
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
TIER_NAMES = ["第一重", "第二重", "第三重", "第四重"]
WUDAO_NAMES = ["武道一", "武道二", "武道三", "武道四"]


def fetch_bytes(url: str, timeout: int = 25) -> bytes:
    last_err = None
    for _ in range(4):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except Exception as e:
            last_err = e
    raise last_err


def fetch_text(url: str, timeout: int = 25) -> str:
    raw = fetch_bytes(url, timeout=timeout)
    for enc in ("utf-8", "gb18030", "gbk"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="ignore")


def clean_text(s: str) -> str:
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


from concurrent.futures import ThreadPoolExecutor, as_completed

DOWNLOAD_QUEUE: list[tuple[str, Path, dict, str, list, dict]] = []


def queue_icon(url: str, dest_base: Path, target_dict: dict, key: str, broken_list: list, meta: dict) -> None:
    if not url:
        target_dict[key] = None
        broken_list.append({**meta, "url": url, "error": "empty url"})
        return
    for ext in (".png", ".jpg", ".jpeg", ".gif", ".webp"):
        cand = dest_base.with_suffix(ext)
        if cand.exists() and cand.stat().st_size > 0:
            target_dict[key] = str(cand.relative_to(ROOT))
            return
    if url.startswith("//"):
        url = "https:" + url
    DOWNLOAD_QUEUE.append((url, dest_base, target_dict, key, broken_list, meta))


def _download_one(url: str, dest_base: Path) -> tuple[str | None, str | None]:
    try:
        data = fetch_bytes(url, timeout=20)
        ext = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
        if ext not in (".png", ".jpg", ".jpeg", ".gif", ".webp"):
            ext = ".png"
        dest = dest_base.with_suffix(ext)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        return str(dest.relative_to(ROOT)), None
    except Exception as e:
        return None, str(e)


def flush_downloads(max_workers: int = 16) -> None:
    if not DOWNLOAD_QUEUE:
        return
    print(f"Downloading {len(DOWNLOAD_QUEUE)} uncached icons with {max_workers} workers...")
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        fut_map = {
            pool.submit(_download_one, url, dest_base): (url, target_dict, key, broken_list, meta)
            for url, dest_base, target_dict, key, broken_list, meta in DOWNLOAD_QUEUE
        }
        for fut in as_completed(fut_map):
            url, target_dict, key, broken_list, meta = fut_map[fut]
            local, err = fut.result()
            target_dict[key] = local
            if err:
                broken_list.append({**meta, "url": url, "error": err})
    DOWNLOAD_QUEUE.clear()


def split_10_to_4_tiers(nodes: list[dict]) -> list[dict]:
    """Group 10 nodes into 4 tiers (2, 3, 2, 3)."""
    slices = [(0, 2), (2, 5), (5, 7), (7, 10)]
    tiers = []
    for t_idx, (a, b) in enumerate(slices):
        tiers.append({
            "tier": t_idx + 1,
            "tier_name": TIER_NAMES[t_idx],
            "nodes": nodes[a:b],
        })
    return tiers


def parse_2025_menpa_data() -> dict:
    url = "https://event.changyou.com/tlhj/202506/version/pc/js/data.js"
    js = fetch_text(url)
    m = re.search(r"var\s+menpaData\s*=\s*(\{.*?\});\s*(?://[^\n]*\n\s*)*var\s+jingcaiData", js, re.S)
    if not m:
        raise RuntimeError("Could not locate menpaData in 2025 data.js")
    json_str = re.sub(r'([{,]\s*)([a-zA-Z_]\w*)\s*:', r'\1"\2":', m.group(1))
    return json.loads(json_str)


def parse_event_liupai_uls(page_url: str, page_html: str, passive_map: dict, wudao_idx: int) -> dict:
    """Parse 202109 (武道一), 202206 (武道二), 202307 (武道三) event pages.
    Returns {(sect_id, liupai_id): wudao_obj}.
    """
    out = {}
    matches = list(re.finditer(r"流派被动[：:]\s*([^<\n]+)", page_html))
    for i, m in enumerate(matches):
        bd_name = clean_text(m.group(1))
        if bd_name not in passive_map:
            continue
        sect_id, lp_id = passive_map[bd_name]
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(page_html)
        chunk = page_html[start:end]
        uls = re.findall(r'<ul class="list_lp_tf_xq[^"]*">(.*?)</ul>', chunk, re.S)
        icon_dir = DATA_DIR / sect_id / "icons" / "wudao"
        tiers = []
        broken = []
        for t_idx, ul in enumerate(uls[:4], start=1):
            lis = re.findall(r"<li>(.*?)</li>", ul, re.S)
            nodes = []
            for n_idx, li in enumerate(lis, start=1):
                img_m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', li)
                img_url = urllib.parse.urljoin(page_url, img_m.group(1).strip()) if img_m else ""
                em_m = re.search(r"<em>(.*?)</em>", li, re.S)
                req_m = re.search(r"<i>(.*?)</i>", li, re.S)
                span_m = re.search(r"<span>(.*?)</span>", li, re.S)
                name = clean_text(em_m.group(1)) if em_m else ""
                req_txt = clean_text(req_m.group(1)).strip("()（）") if req_m else ""
                desc = clean_text(span_m.group(1)) if span_m else ""
                node = {
                    "name": name,
                    "requirement": req_txt,
                    "description": desc,
                    "icon_url": img_url,
                    "icon_local": None,
                }
                queue_icon(img_url, icon_dir / f"{lp_id}_wd{wudao_idx}_{t_idx}_{n_idx}", node, "icon_local", broken, {"wudao": WUDAO_NAMES[wudao_idx - 1], "name": name})
                nodes.append(node)
            tiers.append({
                "tier": t_idx,
                "tier_name": TIER_NAMES[t_idx - 1],
                "nodes": nodes,
            })
        out[(sect_id, lp_id)] = (
            {
                "wudao_index": wudao_idx,
                "wudao_name": WUDAO_NAMES[wudao_idx - 1],
                "source_url": page_url,
                "tiers": tiers,
            },
            broken,
        )
    return out


def parse_mantuo_wd12(passive_map: dict) -> dict:
    """Mantuo Wudao 1 & 2 from 20220903 page (each liupai block has 8 list_lp_tf_xq uls: 4 for wd1, 4 for wd2)."""
    url = "https://tlhj-activity.changyou.com/tlhj/xmp/20220903/public/pc/index.shtml"
    page_html = fetch_text(url)
    out = {}
    matches = list(re.finditer(r"流派被动[：:]\s*([^<\n]+)", page_html))
    icon_dir = DATA_DIR / "mantuo" / "icons" / "wudao"
    for i, m in enumerate(matches):
        bd_name = clean_text(m.group(1))
        if bd_name not in passive_map:
            continue
        sect_id, lp_id = passive_map[bd_name]
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(page_html)
        chunk = page_html[start:end]
        uls = re.findall(r'<ul class="list_lp_tf_xq[^"]*">(.*?)</ul>', chunk, re.S)
        wudao_pair = []
        broken_all = []
        for wd_idx, ul_slice in [(1, uls[0:4]), (2, uls[4:8])]:
            tiers = []
            for t_idx, ul in enumerate(ul_slice, start=1):
                lis = re.findall(r"<li>(.*?)</li>", ul, re.S)
                nodes = []
                for n_idx, li in enumerate(lis, start=1):
                    img_m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', li)
                    img_url = urllib.parse.urljoin(url, img_m.group(1).strip()) if img_m else ""
                    em_m = re.search(r"<em>(.*?)</em>", li, re.S)
                    req_m = re.search(r"<i>(.*?)</i>", li, re.S)
                    span_m = re.search(r"<span>(.*?)</span>", li, re.S)
                    name = clean_text(em_m.group(1)) if em_m else ""
                    req_txt = clean_text(req_m.group(1)).strip("()（）") if req_m else ""
                    desc = clean_text(span_m.group(1)) if span_m else ""
                    node = {
                        "name": name,
                        "requirement": req_txt,
                        "description": desc,
                        "icon_url": img_url,
                        "icon_local": None,
                    }
                    queue_icon(img_url, icon_dir / f"{lp_id}_wd{wd_idx}_{t_idx}_{n_idx}", node, "icon_local", broken_all, {"wudao": WUDAO_NAMES[wd_idx - 1], "name": name})
                    nodes.append(node)
                tiers.append({"tier": t_idx, "tier_name": TIER_NAMES[t_idx - 1], "nodes": nodes})
            wudao_pair.append({
                "wudao_index": wd_idx,
                "wudao_name": WUDAO_NAMES[wd_idx - 1],
                "source_url": url,
                "tiers": tiers,
            })
        out[(sect_id, lp_id)] = (wudao_pair, broken_all)
    return out


def parse_erengu_wd123(liupai_list: list[dict]) -> dict:
    """Erengu Wudao 1, 2, 3 from 20241008 page (2 liupai x 3 wudao x 4 tiers = 24 wd-info-box)."""
    url = "https://tlhj-activity.changyou.com/tlhj/jezg/20241008/pc/index.shtml"
    page_html = fetch_text(url)
    # 6 wd-info-main blocks: first 3 for liupai 0 (sh), next 3 for liupai 1
    mains = re.findall(r'<div class="wd-info-main[^"]*">(.*?)</div>\s*</div>\s*</div>\s*(?=<div class="wd-info-main|</div>\s*</div>)', page_html, re.S)
    if len(mains) < 6:
        # fallback: split by wd-info-main
        parts = page_html.split('<div class="wd-info-main')[1:7]
        mains = parts

    icon_dir = DATA_DIR / "erengu" / "icons" / "wudao"
    out = {}
    for lp_idx, lp in enumerate(liupai_list):
        lp_id = lp["id"]
        wd_list = []
        broken_all = []
        for wd_idx in range(1, 4):
            block = mains[lp_idx * 3 + (wd_idx - 1)]
            boxes = re.findall(r'<div class="wd-info-box">(.*?)</div>', block, re.S)
            tiers = []
            for t_idx, box in enumerate(boxes[:4], start=1):
                lis = re.findall(r"<li>(.*?)</li>", box, re.S)
                nodes = []
                for n_idx, li in enumerate(lis, start=1):
                    img_m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', li)
                    img_url = urllib.parse.urljoin(url, img_m.group(1).strip()) if img_m else ""
                    p_m = re.search(r"<p>(.*?)</p>", li, re.S)
                    span_m = re.search(r"<span>(.*?)</span>", li, re.S)
                    name = clean_text(p_m.group(1)) if p_m else ""
                    desc = clean_text(span_m.group(1)) if span_m else ""
                    node = {
                        "name": name,
                        "requirement": "",
                        "description": desc,
                        "icon_url": img_url,
                        "icon_local": None,
                    }
                    queue_icon(img_url, icon_dir / f"{lp_id}_wd{wd_idx}_{t_idx}_{n_idx}", node, "icon_local", broken_all, {"wudao": WUDAO_NAMES[wd_idx - 1], "name": name})
                    nodes.append(node)
                tiers.append({"tier": t_idx, "tier_name": TIER_NAMES[t_idx - 1], "nodes": nodes})
            wd_list.append({
                "wudao_index": wd_idx,
                "wudao_name": WUDAO_NAMES[wd_idx - 1],
                "source_url": url,
                "tiers": tiers,
            })
        out[lp_id] = (wd_list, broken_all)
    return out


def collect_murong() -> dict:
    base = "https://tlhj-activity1.changyou.com/tlhj-ztyq1/20260316/"
    url = base + "index.html"
    page = fetch_text(url)
    dia6_start = page.find('id="dia6"')
    if dia6_start == -1:
        dia6_start = page.find("dia6-content")
    dia6 = page[dia6_start:]
    icon_dir = DATA_DIR / "murong" / "icons" / "wudao"
    broken_icons = []

    passives = []
    for cls in ("nf-t", "ys-t"):
        m = re.search(
            rf'<div class="t {cls}"[^>]*>\s*<img src="([^"]+)"[^>]*>\s*<h3>(.*?)</h3>\s*<p>(.*?)</p>',
            dia6,
            re.S,
        )
        img_url = urllib.parse.urljoin(base, m.group(1))
        p_obj = {
            "name": clean_text(m.group(2)),
            "description": clean_text(m.group(3)),
            "icon_url": img_url,
            "icon_local": None,
        }
        queue_icon(img_url, icon_dir / f"{cls.replace('-t', '')}_0", p_obj, "icon_local", broken_icons, {"name": p_obj["name"]})
        passives.append(p_obj)

    wd_nf_start = dia6.find('wd-nf"')
    wd_ys_start = dia6.find('wd-ys"')
    wd_nf_html = dia6[wd_nf_start:wd_ys_start]
    wd_ys_end = dia6.find("dia7", wd_ys_start)
    wd_ys_html = dia6[wd_ys_start:wd_ys_end] if wd_ys_end != -1 else dia6[wd_ys_start:]

    def parse_wudao_list(block_html: str, skill_nums: list[int]) -> list[dict]:
        wudao_list = []
        for idx, snum in enumerate(skill_nums, start=1):
            start_m = re.search(rf'<div class="[^"]*\bskill{snum}\b">', block_html)
            start = start_m.end()
            next_m = re.search(rf'<div class="[^"]*\bskill{snum + 1}\b">', block_html[start:])
            sub = block_html[start:start + next_m.start()] if next_m else block_html[start:]
            items = re.findall(
                r'<div class="items">\s*<div class="t">\s*<h3>(.*?)</h3>(?:\s*<p>(.*?)</p>)?\s*</div>\s*<p class="txt[^"]*">(.*?)</p>',
                sub,
                re.S,
            )
            nodes = []
            for n, req_txt, desc_txt in items:
                nodes.append({
                    "name": clean_text(n),
                    "requirement": clean_text(req_txt or "").strip("()（）"),
                    "description": clean_text(desc_txt),
                    "icon_url": "",
                    "icon_local": None,
                })
            wudao_list.append({
                "wudao_index": idx,
                "wudao_name": WUDAO_NAMES[idx - 1],
                "source_url": url,
                "tiers": split_10_to_4_tiers(nodes),
            })
        return wudao_list

    return {
        "sect_id": "murong",
        "sect_name": "慕容",
        "note": "官网专题页仅单独提供2个流派被动图标，四重武道节点图标集成在专题页背景整图中未单独拆出。",
        "liupai": [
            {
                "id": "liupai_1",
                "name": "流派一（借力流）",
                "feature": "",
                "passive": passives[0],
                "wudao": parse_wudao_list(wd_nf_html, [1, 2, 3, 4]),
            },
            {
                "id": "liupai_2",
                "name": "流派二（蓄气流）",
                "feature": "",
                "passive": passives[1],
                "wudao": parse_wudao_list(wd_ys_html, [5, 6, 7, 8]),
            },
        ],
        "broken_icons": broken_icons,
    }


def collect_kunlun() -> dict:
    page_url = "https://tlhj-activity1.changyou.com/tlhj-q3bbyy/20260907/bc25smkl/pc/index.shtml"
    tab1_url = "https://tlhj-activity1.changyou.com/tlhj-q3bbyy/20260907/act/tlhj/smkl/20260914/pc/js/tab1.js"
    page = fetch_text(page_url)
    js = fetch_text(tab1_url)
    icon_dir = DATA_DIR / "kunlun" / "icons" / "wudao"
    broken_icons = []

    passives = []
    for box_cls in ("jn-box1", "jn-box2"):
        m = re.search(
            rf'<div class="jn-box {box_cls}[^"]*">.*?<div class="jn-pic">\s*<img src="([^"]+)"[^>]*>.*?<p class="wqt1">(.*?)</p>\s*<span class="wqt2">(.*?)</span>',
            page,
            re.S,
        )
        img_url = urllib.parse.urljoin(page_url, m.group(1))
        p_obj = {
            "name": clean_text(m.group(2)),
            "description": clean_text(m.group(3)),
            "icon_url": img_url,
            "icon_local": None,
        }
        queue_icon(img_url, icon_dir / f"{box_cls}_0", p_obj, "icon_local", broken_icons, {"name": p_obj["name"]})
        passives.append(p_obj)

    def parse_talent_box(var_name: str, lp_id: str) -> list[dict]:
        m = re.search(rf"const {var_name} = (\[.*?\]);", js, re.S)
        raw_js = re.sub(r"^\s*//.*$", "", m.group(1), flags=re.M)
        raw_js = re.sub(r",\s*([}\]])", r"\1", raw_js)
        data = json.loads(raw_js)
        wudao_list = []
        node_idx = 0
        for wd_idx, wd_obj in enumerate(data, start=1):
            nodes = []
            for t in wd_obj["talents"]:
                node_idx += 1
                img_url = urllib.parse.urljoin(page_url, t["icon"])
                node = {
                    "name": t["name"],
                    "requirement": t.get("tip", ""),
                    "description": t["desc"],
                    "icon_url": img_url,
                    "icon_local": None,
                }
                queue_icon(img_url, icon_dir / f"{lp_id}_{node_idx}", node, "icon_local", broken_icons, {"wudao": WUDAO_NAMES[wd_idx - 1], "name": t["name"]})
                nodes.append(node)
            wudao_list.append({
                "wudao_index": wd_idx,
                "wudao_name": WUDAO_NAMES[wd_idx - 1],
                "source_url": page_url,
                "tiers": split_10_to_4_tiers(nodes),
            })
        return wudao_list

    return {
        "sect_id": "kunlun",
        "sect_name": "昆仑",
        "liupai": [
            {
                "id": "zhanwang",
                "name": "斩妄",
                "feature": "PVE/属性增伤",
                "passive": passives[0],
                "wudao": parse_talent_box("talentListBox1", "zhanwang"),
            },
            {
                "id": "nuxiao",
                "name": "怒啸",
                "feature": "PVP/机动爆发",
                "passive": passives[1],
                "wudao": parse_talent_box("talentListBox2", "nuxiao"),
            },
        ],
        "broken_icons": broken_icons,
    }


def main():
    print("1. Fetching 2025 Wudao 4 data for 11 sects...")
    menpa_data = parse_2025_menpa_data()
    base_img_2025 = "https://event.changyou.com/tlhj/202506/version/pc/img/skill"
    url_2025 = "https://event.changyou.com/tlhj/202506/version/pc/index.shtml"

    passive_map = {}
    sect_objs = {}
    for sect_id, sdata in menpa_data.items():
        icon_dir = DATA_DIR / sect_id / "icons" / "wudao"
        broken = []
        liupai_list = []
        for lp in sdata["liupai"]:
            pinyin = lp["pinyin"]
            passive_map[lp["beidong"]] = (sect_id, pinyin)
            bd_url = f"{base_img_2025}/{sect_id}/{pinyin}/skill0.png"
            passive_obj = {
                "name": lp["beidong"],
                "description": lp["beidongDesc"],
                "icon_url": bd_url,
                "icon_local": None,
            }
            queue_icon(bd_url, icon_dir / f"{pinyin}_0", passive_obj, "icon_local", broken, {"name": lp["beidong"]})
            tiers_4 = []
            for t_idx, tier_skills in enumerate(lp["skills"], start=1):
                nodes = []
                for sk in tier_skills:
                    sk_id = sk["id"]
                    sk_url = f"{base_img_2025}/{sect_id}/{pinyin}/skill{sk_id}.png"
                    node = {
                        "name": sk["name"],
                        "requirement": "",
                        "description": sk["desc"],
                        "icon_url": sk_url,
                        "icon_local": None,
                    }
                    queue_icon(sk_url, icon_dir / f"{pinyin}_{sk_id}", node, "icon_local", broken, {"wudao": "武道四", "name": sk["name"]})
                    nodes.append(node)
                tiers_4.append({"tier": t_idx, "tier_name": TIER_NAMES[t_idx - 1], "nodes": nodes})
            liupai_list.append({
                "id": pinyin,
                "name": lp["name"],
                "feature": lp.get("tedian", ""),
                "passive": passive_obj,
                "wudao_by_idx": {
                    4: {
                        "wudao_index": 4,
                        "wudao_name": "武道四",
                        "source_url": url_2025,
                        "tiers": tiers_4,
                    }
                },
            })
        sect_objs[sect_id] = {
            "sect_id": sect_id,
            "sect_name": sdata["name"],
            "liupai": liupai_list,
            "broken_icons": broken,
        }

    # 2. Wudao 1, 2, 3 from event pages
    for wd_idx, url in [
        (1, "https://event.changyou.com/tlhj/202109/jhhx/pc/index.shtml"),
        (2, "https://event.changyou.com/tlhj/202206/txdyg/pc/index.shtml"),
        (3, "https://event.changyou.com/tlhj/202307/qxbb/pc/index.shtml"),
    ]:
        print(f"2. Fetching 武道{['一','二','三'][wd_idx-1]} from {url}...")
        page_html = fetch_text(url)
        parsed = parse_event_liupai_uls(url, page_html, passive_map, wd_idx)
        for (sid, lp_id), (wd_obj, brk) in parsed.items():
            for lp in sect_objs[sid]["liupai"]:
                if lp["id"] == lp_id:
                    lp["wudao_by_idx"][wd_idx] = wd_obj
            sect_objs[sid]["broken_icons"].extend(brk)

    # 3. Mantuo Wudao 1 & 2
    print("3. Fetching 曼陀山庄 武道一 & 武道二...")
    mt_parsed = parse_mantuo_wd12(passive_map)
    for (sid, lp_id), (wd_pair, brk) in mt_parsed.items():
        for lp in sect_objs[sid]["liupai"]:
            if lp["id"] == lp_id:
                for wd_obj in wd_pair:
                    lp["wudao_by_idx"][wd_obj["wudao_index"]] = wd_obj
        sect_objs[sid]["broken_icons"].extend(brk)

    # 4. Erengu Wudao 1, 2, 3
    print("4. Fetching 恶人谷 武道一~三...")
    er_parsed = parse_erengu_wd123(sect_objs["erengu"]["liupai"])
    for lp in sect_objs["erengu"]["liupai"]:
        wd_list, brk = er_parsed[lp["id"]]
        for wd_obj in wd_list:
            lp["wudao_by_idx"][wd_obj["wudao_index"]] = wd_obj
        sect_objs["erengu"]["broken_icons"].extend(brk)

    # Finalize wudao_by_idx -> sorted list wudao
    final_list = []
    for sid, sobj in sect_objs.items():
        for lp in sobj["liupai"]:
            by_idx = lp.pop("wudao_by_idx")
            lp["wudao"] = [by_idx[i] for i in sorted(by_idx.keys())]
        final_list.append(sobj)

    print("5. Fetching 慕容 武道一~四...")
    final_list.append(collect_murong())
    print("6. Fetching 昆仑 武道一~四...")
    final_list.append(collect_kunlun())

    flush_downloads(max_workers=16)

    for res in final_list:
        sid = res["sect_id"]
        out_dir = DATA_DIR / sid
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "wudao.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
        wd_counts = [sum(len(t["nodes"]) for t in w["tiers"]) for lp in res["liupai"] for w in lp["wudao"]]
        print(f"  -> {res['sect_name']:5s}: {len(res['liupai'])}流派, 武道={len(res['liupai'][0]['wudao'])}x{len(res['liupai'][1]['wudao'])}, 节点={sum(wd_counts)}, broken={len(res['broken_icons'])}")


if __name__ == "__main__":
    main()

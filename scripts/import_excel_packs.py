#!/usr/bin/env python3
"""Organize, deduplicate, resolve conflicts (newest wins), and export the 9 Excel data packs into data/systems/."""

import json
import os
import re
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SYS_DIR = ROOT / "data" / "systems"
UPLOAD_DIR = Path("/home/antigravity/upload/3f67f776-358e-442a-94d9-22f927f9530c")

FILES = {
    "2025_pack": UPLOAD_DIR / "天龙八部怀旧服整合工具包（2025.4.26）-抖音江山YY-神仙推荐码9300.xlsx",
    "2024_pack": UPLOAD_DIR / "天龙八部怀旧服工具包整合2024.12.30_by江山YY.xlsx",
    "2024_xinjian": UPLOAD_DIR / "新建_XLSX_工作表.xlsx",
    "2024_diaowen": UPLOAD_DIR / "雕纹精绘纹刻数据.xlsx",
    "2023_pack": UPLOAD_DIR / "天龙八部怀旧服萌新工具包整合2023.4.10-by江山YY.xlsx",
    "boss_detail": UPLOAD_DIR / "天龙八部怀旧服副本BOSS详细信息-江山YY.xlsx",
    "pet_0614": UPLOAD_DIR / "珍兽表6.14.xlsx",
    "equip_0623": UPLOAD_DIR / "装备表6.23.xlsx",
    "longyin_2022": UPLOAD_DIR / "龙吟的手稿2022-11-8（补充新增称号）.xlsx",
}

FILE_DATES = {
    "2025_pack": "2025-04-26",
    "2024_pack": "2024-12-30",
    "2024_xinjian": "2024-12-29",
    "2024_diaowen": "2024-06-21",
    "2023_pack": "2023-04-10",
    "boss_detail": "2024-xx (副本BOSS明细)",
    "pet_0614": "2023/2024-06-14",
    "equip_0623": "2022/2023-06-23",
    "longyin_2022": "2022-11-08 (修改 2023-05-03)",
}

_WB_VAL_CACHE = {}
_WB_FRM_CACHE = {}


def _get_wb(key: str, data_only: bool):
    cache = _WB_VAL_CACHE if data_only else _WB_FRM_CACHE
    if key not in cache:
        cache[key] = openpyxl.load_workbook(FILES[key], read_only=True, data_only=data_only)
    return cache[key]


def clean_cell(v) -> str:
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v).strip()


def read_sheet_rows(file_key: str, sheet_name: str, include_formulas: bool = False) -> dict:
    ws_val = _get_wb(file_key, True)[sheet_name]
    rows = []
    for r in ws_val.iter_rows(values_only=True):
        vals = [clean_cell(c) for c in r]
        while vals and not vals[-1]:
            vals.pop()
        if vals:
            rows.append(vals)

    out = {
        "source_file": FILES[file_key].name,
        "source_date": FILE_DATES[file_key],
        "source_sheet": sheet_name,
        "row_count": len(rows),
        "rows": rows,
    }

    if include_formulas:
        ws_frm = _get_wb(file_key, False)[sheet_name]
        formulas = []
        for r_idx, r in enumerate(ws_frm.iter_rows(values_only=True), start=1):
            for c_idx, c in enumerate(r, start=1):
                if isinstance(c, str) and c.startswith("="):
                    col_letter = openpyxl.utils.get_column_letter(c_idx)
                    formulas.append({"cell": f"{col_letter}{r_idx}", "formula": c})
        if formulas:
            out["formulas"] = formulas
    return out


def diff_sheets(topic: str, winner_key: str, winner_sheet: str, older_sources: list[tuple[str, str]], conflicts_log: list):
    w_data = read_sheet_rows(winner_key, winner_sheet)
    w_rows = w_data["rows"]
    for o_key, o_sheet in older_sources:
        o_data = read_sheet_rows(o_key, o_sheet)
        o_rows = o_data["rows"]
        if not o_rows:
            continue
        if w_rows == o_rows:
            conflicts_log.append({
                "topic": topic,
                "status": "identical_deduplicated",
                "kept": f"{FILES[winner_key].name} :: {winner_sheet} ({FILE_DATES[winner_key]})",
                "dropped": f"{FILES[o_key].name} :: {o_sheet} ({FILE_DATES[o_key]})",
            })
        else:
            sample_diffs = []
            diff_cnt = 0
            for i in range(max(len(w_rows), len(o_rows))):
                a = w_rows[i] if i < len(w_rows) else []
                b = o_rows[i] if i < len(o_rows) else []
                if a != b:
                    diff_cnt += 1
                    if len(sample_diffs) < 3:
                        sample_diffs.append({"row_index": i + 1, "newer": a[:6], "older": b[:6]})
            conflicts_log.append({
                "topic": topic,
                "status": "conflict_resolved_by_latest",
                "kept": f"{FILES[winner_key].name} :: {winner_sheet} ({FILE_DATES[winner_key]}, {len(w_rows)}行)",
                "superseded": f"{FILES[o_key].name} :: {o_sheet} ({FILE_DATES[o_key]}, {len(o_rows)}行)",
                "diff_row_count": diff_cnt,
                "sample_diffs": sample_diffs,
            })


def save_json(filename: str, data: dict):
    SYS_DIR.mkdir(parents=True, exist_ok=True)
    p = SYS_DIR / filename
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return p


def main():
    conflicts = []

    # 1. 珍兽系统 (pets.json)
    pets = {
        "system": "珍兽系统",
        "tables": {
            "资质计算器": read_sheet_rows("2025_pack", "2珍兽资质计算器", include_formulas=True),
            "成长率查询": read_sheet_rows("2025_pack", "3珍兽成长率查询"),
            "性格技能发动概率": read_sheet_rows("2025_pack", "6珍兽性格技能发动概率"),
            "宝宝相关概率": read_sheet_rows("2025_pack", "10宝宝相关概率"),
            "升级经验": read_sheet_rows("2024_pack", "珍兽升级经验"),
            "资质上限性格概率": read_sheet_rows("2024_pack", "珍兽资质上限性格概率"),
            "珍兽套装": read_sheet_rows("2024_pack", "珍兽套装"),
            "宝宝成长率区间": read_sheet_rows("pet_0614", "宝宝成长率"),
            "成长的影响": read_sheet_rows("pet_0614", "成长的影响"),
            "资质对属性的影响": read_sheet_rows("pet_0614", "资质对属性的影响"),
            "珍兽悟性提升": read_sheet_rows("pet_0614", "珍兽悟性提升"),
            "珍兽技能介绍": read_sheet_rows("pet_0614", "珍兽技能介绍"),
            "珍兽技能搭配": read_sheet_rows("pet_0614", "珍兽技能搭配"),
            "珍兽综合笔记_龙吟": read_sheet_rows("longyin_2022", "珍兽"),
        },
    }
    diff_sheets("珍兽资质计算器", "2025_pack", "2珍兽资质计算器", [("2024_pack", "珍兽资质计算器"), ("2023_pack", "珍兽资质计算器")], conflicts)
    diff_sheets("珍兽成长率查询", "2025_pack", "3珍兽成长率查询", [("2024_pack", "珍兽成长率查询"), ("2023_pack", "珍兽成长率查询")], conflicts)
    diff_sheets("珍兽性格技能发动概率", "2025_pack", "6珍兽性格技能发动概率", [("2024_pack", "珍兽性格技能发动概率"), ("2023_pack", "珍兽性格技能发动概率")], conflicts)
    diff_sheets("宝宝相关概率", "2025_pack", "10宝宝相关概率", [("2024_pack", "宝宝相关概率"), ("2023_pack", "宝宝相关概率")], conflicts)
    diff_sheets("珍兽套装", "2024_pack", "珍兽套装", [("pet_0614", "珍兽套装")], conflicts)
    save_json("pets.json", pets)

    # 2. 兽魂系统 (beast_soul.json)
    beast_soul = {
        "system": "兽魂系统",
        "tables": {
            "兽魂升阶": read_sheet_rows("2025_pack", "13兽魂升阶"),
            "兽魂升级消耗": read_sheet_rows("2025_pack", "14兽魂升级消耗"),
            "融魂比例推算": read_sheet_rows("2024_pack", "融魂比例推算"),  # 2025_pack 15融魂比例参照 is image-only (0 text rows)
            "兽魂总览": read_sheet_rows("2024_pack", "兽魂"),
            "兽魂图鉴与产出": read_sheet_rows("pet_0614", "兽魂"),
            "兽魂合成说明_龙吟": read_sheet_rows("longyin_2022", "兽魂"),
        },
        "note": "2025.4.26 工具包中的《15融魂比例参照》为纯图片无单元格文本，故保留 2024.12.30《融魂比例推算》数值表。",
    }
    diff_sheets("兽魂升阶", "2025_pack", "13兽魂升阶", [("2024_pack", "兽魂升阶"), ("2023_pack", "兽魂升阶")], conflicts)
    diff_sheets("兽魂升级消耗", "2025_pack", "14兽魂升级消耗", [("2024_pack", "兽魂升级消耗"), ("2023_pack", "兽魂升级消耗")], conflicts)
    diff_sheets("融魂比例推算", "2024_pack", "融魂比例推算", [("2023_pack", "融魂比例推算")], conflicts)
    save_json("beast_soul.json", beast_soul)

    # 3. 灵武系统 (lingwu.json)
    lingwu = {
        "system": "灵武系统",
        "tables": {
            "灵武拓展": read_sheet_rows("2025_pack", "16灵武拓展"),
            "灵武总览": read_sheet_rows("2024_pack", "灵武"),
        },
    }
    diff_sheets("灵武拓展", "2025_pack", "16灵武拓展", [("2024_pack", "灵武拓展"), ("2023_pack", "灵武拓展")], conflicts)
    save_json("lingwu.json", lingwu)

    # 4. 雕纹、精绘、纹刻 (diaowen_wenke.json)
    diaowen_wenke = {
        "system": "雕纹、精绘与纹刻系统",
        "tables": {
            "雕纹纹刻材料消耗": read_sheet_rows("2025_pack", "18雕纹精绘"),
            "纹刻收益分析": read_sheet_rows("2025_pack", "19纹刻收益分析", include_formulas=True),
            "雕纹精绘品级与金蚕丝消耗": read_sheet_rows("2024_xinjian", "精绘", include_formulas=True),
            "雕纹部件与合成图样": read_sheet_rows("equip_0623", "雕纹"),
            "雕纹图样补充_龙吟": read_sheet_rows("longyin_2022", "雕纹"),
        },
    }
    diff_sheets("雕纹纹刻材料消耗", "2025_pack", "18雕纹精绘", [("2024_pack", "雕纹精绘"), ("2024_diaowen", "Sheet1")], conflicts)
    diff_sheets("纹刻收益分析", "2025_pack", "19纹刻收益分析", [("2024_xinjian", "乘虚穿心决心")], conflicts)
    diff_sheets("雕纹部件与合成图样", "equip_0623", "雕纹", [("longyin_2022", "雕纹")], conflicts)
    save_json("diaowen_wenke.json", diaowen_wenke)

    # 5. 武魂系统 (wuhun.json)
    wuhun = {
        "system": "武魂系统",
        "tables": {
            "武魂属性计算器": read_sheet_rows("2025_pack", "20武魂属性计算器", include_formulas=True),
            "武魂培养与合成": read_sheet_rows("equip_0623", "武魂"),
            "武魂详细说明_龙吟": read_sheet_rows("longyin_2022", "武魂"),
        },
    }
    diff_sheets("武魂属性计算器", "2025_pack", "20武魂属性计算器", [("2024_pack", "武魂属性计算器")], conflicts)
    save_json("wuhun.json", wuhun)

    # 6. 七情刃系统 (qiqingren.json)
    qiqingren = {
        "system": "七情刃系统",
        "tables": {
            "七情刃说明书": read_sheet_rows("2025_pack", "21七情刃说明书"),
        },
    }
    diff_sheets("七情刃说明书", "2025_pack", "21七情刃说明书", [("2024_pack", "七情刃说明书")], conflicts)
    save_json("qiqingren.json", qiqingren)

    # 7. 装备、强化、宝石、暗器 (equipment_gem.json)
    equipment_gem = {
        "system": "装备、强化、宝石与暗器",
        "tables": {
            "手工装备概率": read_sheet_rows("2025_pack", "11手工装备概率"),
            "手工装备选择指南": read_sheet_rows("equip_0623", "装备"),
            "装备强化数据": read_sheet_rows("longyin_2022", "装备强化"),
            "暗器修炼与技能": read_sheet_rows("longyin_2022", "暗器"),
            "宝石属性与种类": read_sheet_rows("equip_0623", "石头"),
            "攻击宝石打怪伤害测算": read_sheet_rows("equip_0623", "攻击宝石伤害计算", include_formulas=True),
            "宝石打法推荐": read_sheet_rows("equip_0623", "石头打法"),
            "宝石合成与雕琢费用": read_sheet_rows("longyin_2022", "宝石"),
        },
    }
    diff_sheets("手工装备概率", "2025_pack", "11手工装备概率", [("2024_pack", "手工装备概率")], conflicts)
    save_json("equipment_gem.json", equipment_gem)

    # 8. 战斗、门派数值与经验计算 (combat_sect_calc.json)
    combat_sect_calc = {
        "system": "战斗、门派数值与经验计算",
        "tables": {
            "队伍平均等级计算器": read_sheet_rows("2025_pack", "1队伍平均等级计算器", include_formulas=True),
            "全门派伤害计算器": read_sheet_rows("2025_pack", "4全门派伤害计算器", include_formulas=True),
            "升级心法经验金币": read_sheet_rows("2025_pack", "5升级心法经验、金币"),
            "经验衰减倍率与师徒经验": read_sheet_rows("2025_pack", "9经验衰减倍率、师徒经验"),
            "全门派技能动作与命中会心": read_sheet_rows("2025_pack", "22门派技能详解"),
            "门派属性成长_装备表": read_sheet_rows("equip_0623", "门派成长"),
            "人物伤害计算_装备表": read_sheet_rows("equip_0623", "人物伤害计算", include_formulas=True),
            "门派属性成长_龙吟": read_sheet_rows("longyin_2022", "门派"),
            "武道领悟点数量": read_sheet_rows("longyin_2022", "武道"),
            "战斗技巧": read_sheet_rows("longyin_2022", "战斗技巧"),
        },
    }
    diff_sheets("队伍平均等级计算器", "2025_pack", "1队伍平均等级计算器", [("2024_pack", "队伍平均等级计算器"), ("2023_pack", "队伍平均等级计算器")], conflicts)
    diff_sheets("全门派伤害计算器", "2025_pack", "4全门派伤害计算器", [("2024_pack", "全门派伤害计算器"), ("2023_pack", "全门派伤害计算器")], conflicts)
    diff_sheets("升级心法经验金币", "2025_pack", "5升级心法经验、金币", [("2024_pack", "升级心法经验、金币"), ("2023_pack", "升级心法经验、金币")], conflicts)
    diff_sheets("经验衰减倍率与师徒经验", "2025_pack", "9经验衰减倍率、师徒经验", [("2024_pack", "经验衰减倍率、师徒经验"), ("2023_pack", "经验衰减倍率、师徒经验")], conflicts)
    save_json("combat_sect_calc.json", combat_sect_calc)

    # 9. 副本、BOSS、时间表与掉落 (boss_dungeon.json)
    boss_dungeon = {
        "system": "副本、BOSS与掉落数据",
        "tables": {
            "怀旧新BOSS会防血量汇总": read_sheet_rows("2025_pack", "7怀旧新boss数据"),
            "老副本怪物数据": read_sheet_rows("2025_pack", "8老副本怪物数据"),
            "BOSS时间表": read_sheet_rows("2025_pack", "17BOSS时间表"),
            "副本BOSS汇总": read_sheet_rows("boss_detail", "汇总"),
            "新副本BOSS详细属性": read_sheet_rows("boss_detail", "新副本"),
            "材料掉落": read_sheet_rows("2024_pack", "材料掉落"),
            "奇物爆率估算": read_sheet_rows("2023_pack", "奇物爆率估算"),
            "奇物价格表": read_sheet_rows("2023_pack", "奇物价格表"),
            "野外怪物掉落物品": read_sheet_rows("longyin_2022", "掉落物品"),
        },
    }
    diff_sheets("老副本怪物数据", "2025_pack", "8老副本怪物数据", [("boss_detail", "老副本")], conflicts)
    diff_sheets("BOSS时间表", "2025_pack", "17BOSS时间表", [("2024_pack", "BOSS时间表"), ("2023_pack", "BOSS时间表")], conflicts)
    diff_sheets("BOSS怪物数据", "2025_pack", "8老副本怪物数据", [("2024_pack", "BOSS怪物数据"), ("2023_pack", "BOSS怪物数据")], conflicts)
    save_json("boss_dungeon.json", boss_dungeon)

    # 10. NPC与怪物数据 (npc_monsters.json)
    npc_monsters = {
        "system": "NPC与怪物坐标数据",
        "tables": {
            "NPC和怪物数据": read_sheet_rows("longyin_2022", "NPC和怪物数据"),
        },
    }
    save_json("npc_monsters.json", npc_monsters)

    # 11. 帮派、称号、日程、生活与杂项 (life_guild_tasks.json)
    life_guild_tasks = {
        "system": "帮派、称号、生活技能、跑商、任务与杂项",
        "tables": {
            "帮派建设指南": read_sheet_rows("2025_pack", "12帮派指南"),
            "其他姿势": read_sheet_rows("2025_pack", "23其他姿势"),
            "称号属性加成总览": read_sheet_rows("longyin_2022", "BOSS"),
            "日常活动日程表": read_sheet_rows("longyin_2022", "日程"),
            "跑商路线与价格": read_sheet_rows("longyin_2022", "跑商"),
            "漕运与运镖": read_sheet_rows("longyin_2022", "漕运、运镖"),
            "生活技能": read_sheet_rows("longyin_2022", "生活技能"),
            "任务攻略技巧": read_sheet_rows("longyin_2022", "任务"),
            "藏宝图概率与机制": read_sheet_rows("longyin_2022", "藏宝图"),
            "超远视角调整": read_sheet_rows("longyin_2022", "超远视角调整"),
            "经典服与怀旧服区别": read_sheet_rows("longyin_2022", "其他"),
        },
    }
    diff_sheets("帮派建设指南", "2025_pack", "12帮派指南", [("2024_pack", "帮派指南"), ("2023_pack", "帮派指南")], conflicts)
    diff_sheets("其他姿势", "2025_pack", "23其他姿势", [("2024_pack", "其他姿势"), ("2023_pack", "其他姿势")], conflicts)
    save_json("life_guild_tasks.json", life_guild_tasks)

    # Save conflicts report
    save_json("conflicts_report.json", {"conflicts": conflicts})

    # Print summary
    print("=== Export Summary ===")
    for fn in sorted(SYS_DIR.glob("*.json")):
        print(f"  {fn.name}: {fn.stat().st_size:,} bytes")
    print(f"\nTotal conflict/dedup checks: {len(conflicts)}")
    for c in conflicts:
        if c["status"] == "conflict_resolved_by_latest":
            print(f"  [CONFLICT] {c['topic']}: kept {c['kept']} | superseded {c['superseded']} ({c['diff_row_count']} diff rows)")


if __name__ == "__main__":
    main()

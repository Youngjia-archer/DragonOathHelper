# DragonOathHelper（《天龙八部怀旧服》助手工具）

本仓库用于构建《经典怀旧·新天龙八部》的游戏助手工具，目标运行环境为 **Windows 客户端应用程序** 与 **微信小程序**。目前已完成**全量基础数据库构建**与 **Windows Fluent UI 桌面端 v0.1.0 发布**。

## 桌面端应用（Windows Fluent Design）

桌面端基于 **Electron + React + TypeScript + Microsoft Fluent UI v9** 构建，支持浅色 / 深色模式及 Windows 11 Mica 材质：

- **主页全局搜索**：支持跨 13 门派、331 个技能、1,040 个武道节点、计算器与系统资料实时检索，点击结果直接跳转并高亮定位。
- **技能模块**：十三大门派技能（按心法分组，关联动作时间/命中/会心数据）与武道一至武道四（双流派 × 四重），支持**技能 ↔ 武道双向关联**（悬停展示含图标的关联详情，点击直达）。
- **珍兽模块**：珍兽资质计算器（正反向推算）、珍兽与兽魂全部数值/概率/图鉴查询。
- **装备模块**：武魂属性计算器、雕纹精绘金蚕丝/灵蚕丝消耗计算器，以及雕纹纹刻、手工装备、强化、暗器、宝石、灵武、七情刃资料。
- **副本模块**：新老副本 BOSS 属性明细与汇总、BOSS 刷新时间表、掉落与奇物爆率、9,900+ 条 NPC/怪物坐标分页检索（支持横向滚动与名称列冻结）。
- **日常模块**：队伍平均等级计算器（∑L⁴/∑L³）、全门派伤害计算器，以及日常日程、帮派、称号加成、跑商、漕运、生活技能、心法经验与衰减查询。

### 下载与本地运行

- **直接下载（Windows）**：前往 [GitHub Releases v0.1.0](https://github.com/Youngjia-archer/DragonOathHelper/releases/tag/v0.1.0) 下载安装版 `Setup.0.1.0.exe` 或免安装便携版 `0.1.0.exe`。
- **本地开发与打包**：
  ```bash
  cd desktop
  npm install
  npm run dev          # 启动 Vite 前端开发预览
  npm run electron:dev # 启动 Electron 桌面端
  npm run dist:win     # 打包 Windows .exe
  ```

## 目录结构

```text
├── .github/workflows/
│   └── release.yml               # GitHub Actions 自动构建与发布 Windows .exe
├── desktop/                      # Windows 桌面端应用程序（Electron + Fluent UI v9）
│   ├── electron/                 # Electron 主进程与预加载脚本
│   ├── src/
│   │   ├── components/           # HomePage / Skills / Pets / Equipment / Dungeons / Daily
│   │   ├── services/             # 数据加载、缓存与全局搜索索引
│   │   └── types/                # TypeScript 类型定义
│   ├── package.json
│   └── vite.config.ts
├── data/
│   ├── database.json             # 全库总索引（关联门派数据与11大系统数据包）
│   ├── sects.json                # 十三大门派总索引（技能/武道数量、数据文件路径、官方来源）
│   ├── sects/
│   │   └── <sect_id>/            # 各门派独立目录（共 13 个门派）
│   │       ├── skills.json       # 门派技能（按心法分组：名称、简介、详细描述、图标 URL 与本地路径）
│   │       ├── wudao.json        # 门派武道（双流派、流派被动、武道一~四 × 四重节点与图标）
│   │       └── icons/
│   │           ├── skills/       # 门派技能图标本地缓存
│   │           └── wudao/        # 门派武道图标本地缓存
│   └── systems/                  # 从 9 份玩家/作者资料包整理、去重后的系统基础数据库
│       ├── pets.json             # 珍兽系统（资质/成长/性格概率/悟性/技能/套装/升级经验）
│       ├── beast_soul.json       # 兽魂系统（升阶/升级消耗/融魂比例/图鉴产出）
│       ├── lingwu.json           # 灵武系统（总览/拓展）
│       ├── diaowen_wenke.json    # 雕纹、精绘与纹刻系统（材料消耗/精绘品级/收益分析/图样）
│       ├── wuhun.json            # 武魂系统（属性计算器/合成培养）
│       ├── qiqingren.json        # 七情刃系统（说明书）
│       ├── equipment_gem.json    # 装备、强化、宝石与暗器（手工概率/强化/暗器/宝石价格打法）
│       ├── combat_sect_calc.json # 战斗与门派数值（伤害计算器/心法经验/经验衰减/全门派技能动作命中会心）
│       ├── boss_dungeon.json     # 副本与BOSS（新老副本BOSS属性/BOSS时间表/材料与奇物掉落）
│       ├── npc_monsters.json     # NPC与怪物坐标数据（9,900+条）
│       ├── life_guild_tasks.json # 帮派、称号属性、日常日程、跑商、漕运、生活技能、任务与藏宝图
│       └── conflicts_report.json # 多版本资料冲突检测与合并记录（均以最新修改版本为准）
└── scripts/
    ├── collect_skills.py         # 官网门派技能抓取与图标切分/下载脚本
    ├── collect_wudao.py          # 官网武道（武道一~武道四，各四重）抓取与图标下载脚本
    └── import_excel_packs.py     # Excel 资料包去重、冲突裁决与结构化入库脚本
```

## 已收集门派汇总（共 13 个门派）

所有数据均优先采集自《经典怀旧·新天龙八部》官方网站及官方版本专题页（`tlhj.changyou.com`、`event.changyou.com`、`tlhj-activity*.changyou.com`）。

每个门派均包含 **2 个武道流派**，每个流派包含 **武道一至武道四共 4 套武道**，每套武道包含 **4 重（2+3+2+3 = 10 个节点）**，即每个门派完整收录 **80 个武道节点 + 2 个流派被动**。

| 门派 | 目录 ID | 心法 / 技能（图标） | 武道流派 × 武道数 / 节点数（图标 + 被动） |
| --- | --- | --- | --- |
| 少林 | `shaolin` | 8 / 27（27） | 2 × 4 / 80（80 + 2） |
| 明教 | `mingjiao` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 丐帮 | `gaibang` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 武当 | `wudang` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 峨嵋 | `emei` | 8 / 27（27） | 2 × 4 / 80（80 + 2） |
| 星宿 | `xingxiu` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 天龙 | `tianlong` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 天山 | `tianshan` | 8 / 27（27） | 2 × 4 / 80（80 + 2） |
| 逍遥 | `xiaoyao` | 8 / 26（26） | 2 × 4 / 80（80 + 2） |
| 曼陀山庄 | `mantuo` | 7 / 24（24） | 2 × 4 / 80（80 + 2） |
| 恶人谷 | `erengu` | 7 / 24（24） | 2 × 4 / 80（80 + 2） |
| 慕容 | `murong` | 7 / 23（23） | 2 × 4 / 80（80 + 2） |
| 昆仑 | `kunlun` | 7 / 23（23） | 2 × 4 / 80（80 + 2） |

> **说明**：全部 13 个门派的 **331 个门派技能图标**、**26 个流派被动图标** 与 **1,040 个武道节点图标** 均已 100% 采集并本地化（`broken=0`）。其中武当武道四 `踏云携霆` 图标取自官网移动端资源路径，慕容 80 个武道节点图标已按官网专题页 CSS 精确坐标从 8 张官方武道整图中切分并映射至对应重数与节点。

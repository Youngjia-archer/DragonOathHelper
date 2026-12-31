import type {
  SearchResultItem,
  SectSkillsFile,
  SectSummary,
  SectWudaoFile,
  SkillCombatMeta,
  SystemFileData,
} from '../types/data';

let sectsCache: SectSummary[] | null = null;
const skillsCache = new Map<string, SectSkillsFile>();
const wudaoCache = new Map<string, SectWudaoFile>();
const systemCache = new Map<string, SystemFileData>();
let combatMetaCache: Map<string, SkillCombatMeta> | null = null;
let searchIndexCache: SearchResultItem[] | null = null;

async function fetchJson<T>(relPath: string): Promise<T> {
  const clean = relPath.replace(/^\.?\//, '');
  const res = await fetch(`./${clean}`);
  if (!res.ok) {
    throw new Error(`Failed to load ${clean}: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function getSystemData(filename: string): Promise<SystemFileData> {
  if (!systemCache.has(filename)) {
    const data = await fetchJson<SystemFileData>(`data/systems/${filename}`);
    systemCache.set(filename, data);
  }
  return systemCache.get(filename)!;
}

export async function getSectsIndex(): Promise<SectSummary[]> {
  if (!sectsCache) {
    sectsCache = await fetchJson<SectSummary[]>('data/sects.json');
  }
  return sectsCache;
}

export async function getSectSkills(sectId: string): Promise<SectSkillsFile> {
  if (!skillsCache.has(sectId)) {
    const data = await fetchJson<SectSkillsFile>(`data/sects/${sectId}/skills.json`);
    skillsCache.set(sectId, data);
  }
  return skillsCache.get(sectId)!;
}

export async function getSectWudao(sectId: string): Promise<SectWudaoFile> {
  if (!wudaoCache.has(sectId)) {
    const data = await fetchJson<SectWudaoFile>(`data/sects/${sectId}/wudao.json`);
    wudaoCache.set(sectId, data);
  }
  return wudaoCache.get(sectId)!;
}

export async function getSkillCombatMetaMap(): Promise<Map<string, SkillCombatMeta>> {
  if (combatMetaCache) return combatMetaCache;
  const map = new Map<string, SkillCombatMeta>();
  try {
    const sys = await fetchJson<{
      tables: { '全门派技能动作与命中会心'?: { rows: string[][] } };
    }>('data/systems/combat_sect_calc.json');
    const rows = sys.tables['全门派技能动作与命中会心']?.rows || [];
    for (const r of rows) {
      if (r.length >= 5 && /^\d+$/.test(r[0])) {
        map.set(r[1], {
          skillId: r[0],
          name: r[1],
          actionTimeMs: r[2],
          hitRate: r[3],
          critRate: r[4],
        });
      }
    }
  } catch {
    // non-fatal
  }
  combatMetaCache = map;
  return map;
}

const SYSTEM_QUICK_ITEMS: SearchResultItem[] = [
  { id: 'calc-pet', category: '系统模块', title: '珍兽资质计算器', subtitle: '珍兽 · 计算工具（悟性/灵性正反向推算）', target: { page: 'pets', subTab: 'calc' } },
  { id: 'calc-wuhun', category: '系统模块', title: '武魂属性计算器', subtitle: '装备 · 计算工具（成长率/合成/拓展属性）', target: { page: 'equipment', subTab: 'calc' } },
  { id: 'calc-jinghui', category: '系统模块', title: '雕纹精绘消耗计算器', subtitle: '装备 · 计算工具（金蚕丝/灵蚕丝/元宝）', target: { page: 'equipment', subTab: 'calc' } },
  { id: 'calc-team', category: '系统模块', title: '队伍平均等级计算器', subtitle: '日常 · 计算工具（4次方加权平均等级）', target: { page: 'daily', subTab: 'calc' } },
  { id: 'calc-dmg', category: '系统模块', title: '全门派伤害计算器', subtitle: '日常 · 计算工具（内外功/属性/抗性/下限/打怪）', target: { page: 'daily', subTab: 'calc' } },
  { id: 'data-pet-growth', category: '系统模块', title: '珍兽成长率查询与性格概率', subtitle: '珍兽 · 资料查询', target: { page: 'pets', subTab: 'data', highlightName: '成长率查询' } },
  { id: 'data-beastsoul', category: '系统模块', title: '兽魂升阶与融魂比例', subtitle: '珍兽 · 资料查询', target: { page: 'pets', subTab: 'data', highlightName: '兽魂升阶' } },
  { id: 'data-wenke', category: '系统模块', title: '雕纹纹刻消耗与收益分析', subtitle: '装备 · 资料查询', target: { page: 'equipment', subTab: 'data', highlightName: '纹刻收益分析' } },
  { id: 'data-equip-prob', category: '系统模块', title: '手工装备概率与强化', subtitle: '装备 · 资料查询', target: { page: 'equipment', subTab: 'data', highlightName: '手工装备概率' } },
  { id: 'data-qiqingren', category: '系统模块', title: '七情刃与灵武拓展', subtitle: '装备 · 资料查询', target: { page: 'equipment', subTab: 'data', highlightName: '七情刃说明书' } },
  { id: 'data-boss-new', category: '系统模块', title: '新副本 BOSS 详细属性（水月山庄等）', subtitle: '副本 · 资料查询', target: { page: 'dungeons', subTab: 'boss', highlightName: '新副本BOSS详细属性' } },
  { id: 'data-boss-time', category: '系统模块', title: 'BOSS 刷新时间表与掉落', subtitle: '副本 · 资料查询', target: { page: 'dungeons', subTab: 'boss', highlightName: 'BOSS时间表' } },
  { id: 'data-npc', category: '系统模块', title: 'NPC 与怪物坐标检索', subtitle: '副本 · 9,905 条坐标数据', target: { page: 'dungeons', subTab: 'npc' } },
  { id: 'data-title', category: '系统模块', title: '称号属性加成总览', subtitle: '日常 · 资料查询', target: { page: 'daily', subTab: 'data', highlightName: '称号属性加成总览' } },
  { id: 'data-paoshang', category: '系统模块', title: '跑商路线、帮派指南与日常日程', subtitle: '日常 · 资料查询', target: { page: 'daily', subTab: 'data', highlightName: '跑商路线与价格' } },
];

export async function getSearchIndex(): Promise<SearchResultItem[]> {
  if (searchIndexCache) return searchIndexCache;

  const sects = await getSectsIndex();
  const items: SearchResultItem[] = [...SYSTEM_QUICK_ITEMS];

  await Promise.all(
    sects.map(async (sect) => {
      items.push({
        id: `sect-${sect.sect_id}`,
        category: '门派',
        title: sect.sect_name,
        subtitle: `${sect.xinfa_count} 心法 · ${sect.skill_count} 技能 · ${sect.wudao_set_count} 套武道（${sect.wudao_node_count} 节点）`,
        target: { page: 'skills', sectId: sect.sect_id, subTab: 'skills' },
      });

      const [skillsFile, wudaoFile] = await Promise.all([
        getSectSkills(sect.sect_id),
        getSectWudao(sect.sect_id),
      ]);

      for (const xf of skillsFile.xinfa) {
        for (const sk of xf.skills) {
          items.push({
            id: `skill-${sect.sect_id}-${xf.name}-${sk.name}`,
            category: '门派技能',
            title: sk.name,
            subtitle: `${sect.sect_name} · ${xf.name}${sk.summary ? ` · ${sk.summary}` : ''}`,
            iconLocal: sk.icon_local,
            target: {
              page: 'skills',
              sectId: sect.sect_id,
              subTab: 'skills',
              highlightName: sk.name,
            },
          });
        }
      }

      for (const lp of wudaoFile.liupai) {
        items.push({
          id: `passive-${sect.sect_id}-${lp.id}`,
          category: '流派被动',
          title: lp.passive.name,
          subtitle: `${sect.sect_name} · ${lp.name}流派被动`,
          iconLocal: lp.passive.icon_local,
          target: {
            page: 'skills',
            sectId: sect.sect_id,
            subTab: 'wudao',
            liupaiId: lp.id,
            wudaoIndex: 1,
            highlightName: lp.passive.name,
          },
        });

        for (const wd of lp.wudao) {
          for (const tier of wd.tiers) {
            for (const node of tier.nodes) {
              items.push({
                id: `wudao-${sect.sect_id}-${lp.id}-${wd.wudao_index}-${tier.tier}-${node.name}`,
                category: '武道节点',
                title: node.name,
                subtitle: `${sect.sect_name} · ${lp.name} · ${wd.wudao_name} · ${tier.tier_name}`,
                iconLocal: node.icon_local,
                target: {
                  page: 'skills',
                  sectId: sect.sect_id,
                  subTab: 'wudao',
                  liupaiId: lp.id,
                  wudaoIndex: wd.wudao_index,
                  highlightName: node.name,
                },
              });
            }
          }
        }
      }
    }),
  );

  searchIndexCache = items;
  return items;
}

export function searchItems(index: SearchResultItem[], query: string, limit = 24): SearchResultItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: { item: SearchResultItem; score: number }[] = [];
  for (const item of index) {
    const titleL = item.title.toLowerCase();
    const subL = item.subtitle.toLowerCase();
    let score = 0;
    if (titleL === q) score = 100;
    else if (titleL.startsWith(q)) score = 80;
    else if (titleL.includes(q)) score = 60;
    else if (subL.includes(q)) score = 30;
    if (score > 0) {
      scored.push({ item, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

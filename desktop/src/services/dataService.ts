import type {
  SearchResultItem,
  SectSkillsFile,
  SectSummary,
  SectWudaoFile,
  SkillCombatMeta,
} from '../types/data';

let sectsCache: SectSummary[] | null = null;
const skillsCache = new Map<string, SectSkillsFile>();
const wudaoCache = new Map<string, SectWudaoFile>();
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
  {
    id: 'sys-pets',
    category: '系统模块',
    title: '珍兽系统与兽魂',
    subtitle: '资质计算器、成长率查询、性格技能概率、悟性提升、兽魂升阶与融魂比例',
    target: { page: 'pets' },
  },
  {
    id: 'sys-equip',
    category: '系统模块',
    title: '装备、雕纹纹刻、武魂与宝石',
    subtitle: '手工装备概率、雕纹精绘金蚕丝、纹刻收益、武魂属性计算器、七情刃、宝石打法',
    target: { page: 'equipment' },
  },
  {
    id: 'sys-dungeon',
    category: '系统模块',
    title: '副本 BOSS 与掉落查询',
    subtitle: '怀旧新副本/老副本 BOSS 属性、BOSS 刷新时间表、材料与奇物爆率',
    target: { page: 'dungeons' },
  },
  {
    id: 'sys-daily',
    category: '系统模块',
    title: '日常活动、帮派、跑商与称号',
    subtitle: '日常日程表、帮派建设指南、称号属性加成、跑商路线、生活技能与藏宝图',
    target: { page: 'daily' },
  },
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

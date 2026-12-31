export type NavPage = 'home' | 'skills' | 'pets' | 'equipment' | 'dungeons' | 'daily';

export interface SectSummary {
  sect_id: string;
  sect_name: string;
  xinfa_count: number;
  skill_count: number;
  skill_icons_downloaded: number;
  wudao_liupai_count: number;
  wudao_set_count: number;
  wudao_tier_count: number;
  wudao_node_count: number;
  wudao_icons_downloaded: number;
  skills_file: string;
  wudao_file: string;
}

export interface SkillItem {
  name: string;
  summary: string;
  description: string;
  icon_url: string;
  icon_local: string | null;
}

export interface XinfaGroup {
  name: string;
  description: string;
  skills: SkillItem[];
}

export interface SectSkillsFile {
  sect_id: string;
  sect_name: string;
  source_url: string;
  xinfa: XinfaGroup[];
}

export interface WudaoNode {
  name: string;
  requirement: string;
  description: string;
  icon_url: string;
  icon_local: string | null;
}

export interface WudaoTier {
  tier: number;
  tier_name: string;
  nodes: WudaoNode[];
}

export interface WudaoSet {
  wudao_index: number;
  wudao_name: string;
  source_url: string;
  tiers: WudaoTier[];
}

export interface WudaoPassive {
  name: string;
  description: string;
  icon_url: string;
  icon_local: string | null;
}

export interface LiupaiItem {
  id: string;
  name: string;
  feature: string;
  passive: WudaoPassive;
  wudao: WudaoSet[];
}

export interface SectWudaoFile {
  sect_id: string;
  sect_name: string;
  liupai: LiupaiItem[];
}

export interface SkillCombatMeta {
  skillId: string;
  name: string;
  actionTimeMs: string;
  hitRate: string;
  critRate: string;
}

export interface NavigationTarget {
  page: NavPage;
  sectId?: string;
  subTab?: string;
  liupaiId?: string;
  wudaoIndex?: number;
  highlightName?: string;
}

export interface SystemTableData {
  source_file: string;
  source_date: string;
  source_sheet: string;
  row_count: number;
  rows: string[][];
}

export interface SystemFileData {
  system: string;
  note?: string;
  tables: Record<string, SystemTableData>;
}

export interface SearchResultItem {
  id: string;
  category: '门派' | '门派技能' | '流派被动' | '武道节点' | '系统模块';
  title: string;
  subtitle: string;
  iconLocal?: string | null;
  target: NavigationTarget;
}

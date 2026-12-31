import React, { useCallback, useState } from 'react';
import {
  Button,
  Caption1,
  FluentProvider,
  webDarkTheme,
  webLightTheme,
} from '@fluentui/react-components';
import {
  AnimalCat24Regular,
  CalendarLtr24Regular,
  Crown24Regular,
  Home24Regular,
  Shield24Regular,
  Sparkle24Regular,
  WeatherMoon20Regular,
  WeatherSunny20Regular,
} from '@fluentui/react-icons';
import { HomePage } from './components/HomePage';
import { ModulePlaceholder } from './components/ModulePlaceholder';
import { SkillsModule } from './components/SkillsModule';
import type { NavPage, NavigationTarget } from './types/data';

const NAV_ITEMS: { key: NavPage; label: string; icon: React.ReactNode }[] = [
  { key: 'home', label: '主页', icon: <Home24Regular /> },
  { key: 'skills', label: '技能', icon: <Sparkle24Regular /> },
  { key: 'pets', label: '珍兽', icon: <AnimalCat24Regular /> },
  { key: 'equipment', label: '装备', icon: <Shield24Regular /> },
  { key: 'dungeons', label: '副本', icon: <Crown24Regular /> },
  { key: 'daily', label: '日常', icon: <CalendarLtr24Regular /> },
];

export const App: React.FC = () => {
  const [page, setPage] = useState<NavPage>('home');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [pendingTarget, setPendingTarget] = useState<NavigationTarget | null>(null);

  const handleNavigate = useCallback((target: NavigationTarget) => {
    setPage(target.page);
    setPendingTarget(target);
  }, []);

  const clearPendingTarget = useCallback(() => {
    setPendingTarget(null);
  }, []);

  return (
    <FluentProvider theme={isDark ? webDarkTheme : webLightTheme}>
      <div className="app-shell">
        {/* Windows 11 NavigationView Rail */}
        <aside className="nav-rail">
          <div className="nav-brand">
            <div className="nav-brand-badge">龙</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, lineHeight: '1.2' }}>天龙怀旧助手</div>
              <Caption1 style={{ opacity: 0.7 }}>DragonOathHelper</Caption1>
            </div>
          </div>

          <nav className="nav-list" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`nav-item ${page === item.key ? 'active' : ''}`}
                onClick={() => setPage(item.key)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="nav-footer">
            <Button
              appearance="subtle"
              icon={isDark ? <WeatherSunny20Regular /> : <WeatherMoon20Regular />}
              onClick={() => setIsDark((d) => !d)}
              style={{ justifyContent: 'flex-start' }}
            >
              {isDark ? '浅色模式' : '深色模式'}
            </Button>
          </div>
        </aside>

        {/* Main Content Stage */}
        <main className="main-stage">
          {page === 'home' && <HomePage onNavigate={handleNavigate} />}
          {page === 'skills' && (
            <SkillsModule initialTarget={pendingTarget} onTargetConsumed={clearPendingTarget} />
          )}
          {page === 'pets' && (
            <ModulePlaceholder
              title="珍兽与兽魂"
              description="涵盖珍兽资质/成长率计算、性格技能发动概率、悟性提升、珍兽套装及兽魂升阶融魂数据。"
              dataFiles={['data/systems/pets.json', 'data/systems/beast_soul.json']}
              plannedFeatures={[
                '珍兽资质与成长率实时计算器',
                '性格技能发动概率与打书搭配推荐',
                '兽魂升阶、升级消耗与融魂比例查询',
              ]}
            />
          )}
          {page === 'equipment' && (
            <ModulePlaceholder
              title="装备、雕纹、武魂与宝石"
              description="涵盖手工装备概率、雕纹精绘金蚕丝消耗、纹刻收益、武魂属性计算器、七情刃与宝石打法。"
              dataFiles={[
                'data/systems/equipment_gem.json',
                'data/systems/diaowen_wenke.json',
                'data/systems/wuhun.json',
                'data/systems/lingwu.json',
                'data/systems/qiqingren.json',
              ]}
              plannedFeatures={[
                '雕纹精绘品级与金蚕丝/灵蚕丝消耗计算',
                '纹刻（穿心/决心/乘虚/猛击）暴击收益对比',
                '武魂属性计算器与七情刃/灵武拓展查询',
              ]}
            />
          )}
          {page === 'dungeons' && (
            <ModulePlaceholder
              title="副本与 BOSS"
              description="涵盖怀旧新老副本 BOSS 详细属性、会防血量汇总、野外 BOSS 刷新时间表与材料/奇物掉落。"
              dataFiles={['data/systems/boss_dungeon.json', 'data/systems/npc_monsters.json']}
              plannedFeatures={[
                '新老副本 BOSS 会防/内外防/血上限检索',
                '野外与门派 BOSS 刷新时间表（含倒计时提醒）',
                '材料掉落与奇物爆率价格查询',
              ]}
            />
          )}
          {page === 'daily' && (
            <ModulePlaceholder
              title="日常、帮派与生活技能"
              description="涵盖日常活动日程表、帮派建设指南、称号属性加成总览、跑商路线、漕运运镖与生活技能。"
              dataFiles={['data/systems/life_guild_tasks.json', 'data/systems/combat_sect_calc.json']}
              plannedFeatures={[
                '每日活动日程表与任务技巧',
                '称号属性加成筛选与获取方式查询',
                '跑商价格表、漕运与生活技能配方查询',
              ]}
            />
          )}
        </main>
      </div>
    </FluentProvider>
  );
};

export default App;

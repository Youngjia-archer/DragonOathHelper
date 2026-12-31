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
import { DailyModule } from './components/DailyModule';
import { DungeonsModule } from './components/DungeonsModule';
import { EquipmentModule } from './components/EquipmentModule';
import { HomePage } from './components/HomePage';
import { PetsModule } from './components/PetsModule';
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
            <PetsModule initialTarget={pendingTarget} onTargetConsumed={clearPendingTarget} />
          )}
          {page === 'equipment' && (
            <EquipmentModule initialTarget={pendingTarget} onTargetConsumed={clearPendingTarget} />
          )}
          {page === 'dungeons' && (
            <DungeonsModule initialTarget={pendingTarget} onTargetConsumed={clearPendingTarget} />
          )}
          {page === 'daily' && (
            <DailyModule initialTarget={pendingTarget} onTargetConsumed={clearPendingTarget} />
          )}
        </main>
      </div>
    </FluentProvider>
  );
};

export default App;

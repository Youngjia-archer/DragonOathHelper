import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Spinner,
  Tab,
  TabList,
  Title2,
  tokens,
} from '@fluentui/react-components';
import { getSystemData } from '../services/dataService';
import type { NavigationTarget, SystemFileData } from '../types/data';
import { SystemTableViewer } from './SystemTableViewer';

interface DungeonsModuleProps {
  initialTarget?: NavigationTarget | null;
  onTargetConsumed?: () => void;
}

export const DungeonsModule: React.FC<DungeonsModuleProps> = ({ initialTarget, onTargetConsumed }) => {
  const [tab, setTab] = useState<'boss' | 'npc'>('boss');
  const [bossData, setBossData] = useState<SystemFileData | null>(null);
  const [npcData, setNpcData] = useState<SystemFileData | null>(null);
  const [selectedTableKey, setSelectedTableKey] = useState<string>('怀旧新BOSS会防血量汇总');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getSystemData('boss_dungeon.json'), getSystemData('npc_monsters.json')])
      .then(([b, n]) => {
        setBossData(b);
        setNpcData(n);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!initialTarget) return;
    if (initialTarget.subTab === 'boss' || initialTarget.subTab === 'npc') {
      setTab(initialTarget.subTab);
    }
    if (initialTarget.highlightName) {
      if (npcData?.tables[initialTarget.highlightName]) {
        setTab('npc');
      } else if (bossData?.tables[initialTarget.highlightName]) {
        setTab('boss');
        setSelectedTableKey(initialTarget.highlightName);
      }
    }
    onTargetConsumed?.();
  }, [initialTarget, onTargetConsumed, bossData, npcData]);

  const bossTableKeys = bossData ? Object.keys(bossData.tables) : [];
  const activeBossTable =
    bossData?.tables[selectedTableKey] || (bossTableKeys.length > 0 ? bossData?.tables[bossTableKeys[0]] : undefined);
  const npcTable = npcData?.tables['NPC和怪物数据'];

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Title2 as="h1">副本与 BOSS</Title2>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'boss' | 'npc')}>
        <Tab value="boss">副本 BOSS 与掉落</Tab>
        <Tab value="npc">NPC 与怪物坐标检索</Tab>
      </TabList>

      {loading ? (
        <div style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner label="正在加载副本与怪物数据..." />
        </div>
      ) : tab === 'boss' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ padding: '12px 14px', borderRadius: 10, background: tokens.colorNeutralBackground2 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {bossTableKeys.map((k) => (
                <Button
                  key={k}
                  size="small"
                  appearance={selectedTableKey === k ? 'primary' : 'subtle'}
                  onClick={() => setSelectedTableKey(k)}
                >
                  {k}
                </Button>
              ))}
            </div>
          </Card>

          {activeBossTable && <SystemTableViewer title={selectedTableKey} table={activeBossTable} />}
        </div>
      ) : (
        npcTable && <SystemTableViewer title="NPC 和怪物数据（支持按名称/地图/坐标检索）" table={npcTable} pageSize={50} />
      )}
    </div>
  );
};

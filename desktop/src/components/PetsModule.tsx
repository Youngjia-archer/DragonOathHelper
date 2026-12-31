import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Caption1,
  Card,
  Input,
  Label,
  Radio,
  RadioGroup,
  Select,
  Spinner,
  Subtitle1,
  Tab,
  TabList,
  Title2,
  tokens,
} from '@fluentui/react-components';
import { getSystemData } from '../services/dataService';
import type { NavigationTarget, SystemFileData } from '../types/data';
import { SystemTableViewer } from './SystemTableViewer';

const WUXING_MULT: Record<number, number> = {
  1: 1.01, 2: 1.015, 3: 1.021, 4: 1.03, 5: 1.08,
  6: 1.11, 7: 1.145, 8: 1.235, 9: 1.3, 10: 1.393,
};
const LINGXING_NORMAL: Record<number, number> = {
  1: 1.01, 2: 1.02, 3: 1.05, 4: 1.07, 5: 1.11,
  6: 1.14, 7: 1.18, 8: 1.22, 9: 1.26, 10: 1.31,
};
const LINGXING_SUPER: Record<number, number> = {
  1: 1.01, 2: 1.02, 3: 1.05, 4: 1.07, 5: 1.12,
  6: 1.15, 7: 1.2, 8: 1.24, 9: 1.28, 10: 1.34,
};

interface PetsModuleProps {
  initialTarget?: NavigationTarget | null;
  onTargetConsumed?: () => void;
}

export const PetsModule: React.FC<PetsModuleProps> = ({ initialTarget, onTargetConsumed }) => {
  const [tab, setTab] = useState<'calc' | 'data'>('calc');
  const [petsData, setPetsData] = useState<SystemFileData | null>(null);
  const [beastSoulData, setBeastSoulData] = useState<SystemFileData | null>(null);
  const [selectedSource, setSelectedSource] = useState<'pets' | 'beast_soul'>('pets');
  const [selectedTableKey, setSelectedTableKey] = useState<string>('成长率查询');
  const [loading, setLoading] = useState(true);

  // Calculator state
  const [isSuper, setIsSuper] = useState<'normal' | 'super'>('normal');
  const [wuxing, setWuxing] = useState<number>(10);
  const [lingxing, setLingxing] = useState<number>(10);
  const [rawApt, setRawApt] = useState<string>('2193');
  const [targetApt, setTargetApt] = useState<string>('4000');

  useEffect(() => {
    Promise.all([getSystemData('pets.json'), getSystemData('beast_soul.json')])
      .then(([p, bs]) => {
        setPetsData(p);
        setBeastSoulData(bs);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!initialTarget) return;
    if (initialTarget.subTab === 'calc' || initialTarget.subTab === 'data') {
      setTab(initialTarget.subTab);
    }
    if (initialTarget.highlightName) {
      if (beastSoulData?.tables[initialTarget.highlightName]) {
        setSelectedSource('beast_soul');
        setSelectedTableKey(initialTarget.highlightName);
        setTab('data');
      } else if (petsData?.tables[initialTarget.highlightName]) {
        setSelectedSource('pets');
        setSelectedTableKey(initialTarget.highlightName);
        setTab('data');
      }
    }
    onTargetConsumed?.();
  }, [initialTarget, onTargetConsumed, petsData, beastSoulData]);

  const wxMult = WUXING_MULT[wuxing] ?? 1;
  const lxMult = (isSuper === 'super' ? LINGXING_SUPER : LINGXING_NORMAL)[lingxing] ?? 1;

  const forwardResult = useMemo(() => {
    const v = parseFloat(rawApt);
    if (Number.isNaN(v)) return '—';
    const step1 = Math.floor(v * wxMult);
    const step2 = Math.floor(step1 * lxMult);
    return `${(v * wxMult * lxMult).toFixed(2)}（游戏内逐级取整约 ${step2}）`;
  }, [rawApt, wxMult, lxMult]);

  const reverseResult = useMemo(() => {
    const v = parseFloat(targetApt);
    if (Number.isNaN(v)) return '—';
    return `${(v / wxMult / lxMult).toFixed(2)}`;
  }, [targetApt, wxMult, lxMult]);

  const activeData = selectedSource === 'pets' ? petsData : beastSoulData;
  const tableKeys = activeData ? Object.keys(activeData.tables) : [];
  const activeTable = activeData?.tables[selectedTableKey] || (tableKeys.length > 0 ? activeData?.tables[tableKeys[0]] : undefined);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Title2 as="h1">珍兽与兽魂</Title2>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'calc' | 'data')}>
        <Tab value="calc">计算工具</Tab>
        <Tab value="data">资料查询</Tab>
      </TabList>

      {loading ? (
        <div style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner label="正在加载珍兽与兽魂数据..." />
        </div>
      ) : tab === 'calc' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card style={{ padding: '20px 22px', borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Subtitle1>珍兽资质计算器</Subtitle1>
              <Badge appearance="tint" color="brand">
                悟性 × 灵性
              </Badge>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 18 }}>
              <div>
                <Label style={{ display: 'block', marginBottom: 6 }}>宝宝类型</Label>
                <RadioGroup
                  layout="horizontal"
                  value={isSuper}
                  onChange={(_, d) => setIsSuper(d.value as 'normal' | 'super')}
                >
                  <Radio value="normal" label="非超灵宝宝" />
                  <Radio value="super" label="超灵宝宝" />
                </RadioGroup>
              </div>

              <div>
                <Label htmlFor="pet-wx" style={{ display: 'block', marginBottom: 6 }}>
                  悟性等级（倍率 ×{wxMult}）
                </Label>
                <Select
                  id="pet-wx"
                  value={String(wuxing)}
                  onChange={(_, d) => setWuxing(Number(d.value))}
                  style={{ width: '100%' }}
                >
                  {Object.entries(WUXING_MULT).map(([lv, m]) => (
                    <option key={lv} value={lv}>
                      悟性 {lv} 级（×{m}）
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="pet-lx" style={{ display: 'block', marginBottom: 6 }}>
                  灵性等级（倍率 ×{lxMult}）
                </Label>
                <Select
                  id="pet-lx"
                  value={String(lingxing)}
                  onChange={(_, d) => setLingxing(Number(d.value))}
                  style={{ width: '100%' }}
                >
                  {Object.keys(LINGXING_NORMAL).map((lv) => {
                    const n = Number(lv);
                    const m = (isSuper === 'super' ? LINGXING_SUPER : LINGXING_NORMAL)[n];
                    return (
                      <option key={lv} value={lv}>
                        灵性 {lv} 级（×{m}）
                      </option>
                    );
                  })}
                </Select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <Card style={{ padding: 14, background: tokens.colorNeutralBackground2 }}>
                <Label htmlFor="raw-apt" style={{ fontWeight: 600, marginBottom: 6, display: 'block' }}>
                  正向推算：输入原始资质
                </Label>
                <Input
                  id="raw-apt"
                  type="number"
                  value={rawApt}
                  onChange={(_, d) => setRawApt(d.value)}
                  style={{ width: '100%', marginBottom: 10 }}
                />
                <Caption1 style={{ color: tokens.colorNeutralForeground2 }}>
                  提升后资质：<strong style={{ color: tokens.colorBrandForeground1, fontSize: 15 }}>{forwardResult}</strong>
                </Caption1>
              </Card>

              <Card style={{ padding: 14, background: tokens.colorNeutralBackground2 }}>
                <Label htmlFor="target-apt" style={{ fontWeight: 600, marginBottom: 6, display: 'block' }}>
                  反向推算：输入目标资质
                </Label>
                <Input
                  id="target-apt"
                  type="number"
                  value={targetApt}
                  onChange={(_, d) => setTargetApt(d.value)}
                  style={{ width: '100%', marginBottom: 10 }}
                />
                <Caption1 style={{ color: tokens.colorNeutralForeground2 }}>
                  所需原始资质：<strong style={{ color: tokens.colorBrandForeground1, fontSize: 15 }}>{reverseResult}</strong>
                </Caption1>
              </Card>
            </div>

            <Caption1 style={{ color: tokens.colorNeutralForeground3, marginTop: 12, display: 'block' }}>
              参考：超灵宝宝需 2144 基础资质可达双十 4001；非超灵宝宝需 2193 基础资质可达双十 4000。
            </Caption1>
          </Card>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ padding: '12px 14px', borderRadius: 10, background: tokens.colorNeutralBackground2 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <Button
                size="small"
                appearance={selectedSource === 'pets' ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedSource('pets');
                  if (petsData) setSelectedTableKey(Object.keys(petsData.tables)[0]);
                }}
              >
                珍兽资料表
              </Button>
              <Button
                size="small"
                appearance={selectedSource === 'beast_soul' ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedSource('beast_soul');
                  if (beastSoulData) setSelectedTableKey(Object.keys(beastSoulData.tables)[0]);
                }}
              >
                兽魂资料表
              </Button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {tableKeys.map((k) => (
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

          {activeTable && <SystemTableViewer title={selectedTableKey} table={activeTable} />}
        </div>
      )}
    </div>
  );
};

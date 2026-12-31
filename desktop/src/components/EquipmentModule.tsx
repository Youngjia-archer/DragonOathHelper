import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Caption1,
  Card,
  Input,
  Label,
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

const WUHUN_SYNTH_MULT: Record<number, number> = {
  1: 1.0, 2: 1.05, 3: 1.1, 4: 1.15, 5: 1.25,
  6: 1.35, 7: 1.45, 8: 1.6, 9: 1.75, 10: 1.9,
};
const WUHUN_BASE_VALUES = [
  { ext: 1, attr: 30, res: 5, lower: 2 },
  { ext: 2, attr: 41, res: 11, lower: 3 },
  { ext: 3, attr: 63, res: 16, lower: 4 },
  { ext: 4, attr: 93, res: 24, lower: 5 },
  { ext: 5, attr: 131, res: 33, lower: 7 },
  { ext: 6, attr: 174, res: 44, lower: 9 },
  { ext: 7, attr: 223, res: 56, lower: 12 },
  { ext: 8, attr: 277, res: 70, lower: 14 },
];

type EquipSysKey = 'diaowen_wenke' | 'equipment_gem' | 'wuhun' | 'lingwu' | 'qiqingren';

const EQUIP_SOURCES: { key: EquipSysKey; file: string; label: string }[] = [
  { key: 'diaowen_wenke', file: 'diaowen_wenke.json', label: '雕纹与纹刻' },
  { key: 'equipment_gem', file: 'equipment_gem.json', label: '装备与宝石暗器' },
  { key: 'wuhun', file: 'wuhun.json', label: '武魂' },
  { key: 'lingwu', file: 'lingwu.json', label: '灵武' },
  { key: 'qiqingren', file: 'qiqingren.json', label: '七情刃' },
];

interface EquipmentModuleProps {
  initialTarget?: NavigationTarget | null;
  onTargetConsumed?: () => void;
}

export const EquipmentModule: React.FC<EquipmentModuleProps> = ({ initialTarget, onTargetConsumed }) => {
  const [tab, setTab] = useState<'calc' | 'data'>('calc');
  const [datasets, setDatasets] = useState<Partial<Record<EquipSysKey, SystemFileData>>>({});
  const [selectedSource, setSelectedSource] = useState<EquipSysKey>('diaowen_wenke');
  const [selectedTableKey, setSelectedTableKey] = useState<string>('雕纹纹刻材料消耗');
  const [loading, setLoading] = useState(true);

  // 武魂计算器
  const [growthRate, setGrowthRate] = useState<string>('789');
  const [synthLv, setSynthLv] = useState<number>(7);

  // 雕纹精绘计算器
  const [fromGradeIdx, setFromGradeIdx] = useState<number>(0);
  const [toGradeIdx, setToGradeIdx] = useState<number>(10);

  useEffect(() => {
    Promise.all(EQUIP_SOURCES.map((s) => getSystemData(s.file).then((d) => [s.key, d] as const)))
      .then((entries) => {
        const map: Partial<Record<EquipSysKey, SystemFileData>> = {};
        for (const [k, d] of entries) map[k] = d;
        setDatasets(map);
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
      for (const s of EQUIP_SOURCES) {
        if (datasets[s.key]?.tables[initialTarget.highlightName]) {
          setSelectedSource(s.key);
          setSelectedTableKey(initialTarget.highlightName);
          setTab('data');
          break;
        }
      }
    }
    onTargetConsumed?.();
  }, [initialTarget, onTargetConsumed, datasets]);

  const wuhunRows = useMemo(() => {
    const gr = Math.max(0, parseFloat(growthRate) || 0);
    const mult = WUHUN_SYNTH_MULT[synthLv] ?? 1.45;
    return WUHUN_BASE_VALUES.map((b) => {
      const attrExact = (b.attr * mult * gr) / 1000;
      const resExact = (b.res * mult * gr) / 1000;
      const lowerExact = (b.lower * mult * gr) / 1000;
      return {
        ext: b.ext,
        attrVal: Math.ceil(attrExact),
        resVal: Math.ceil(resExact),
        lowerVal: Math.ceil(lowerExact),
        attrExact: attrExact.toFixed(2),
        resExact: resExact.toFixed(2),
        lowerExact: lowerExact.toFixed(2),
      };
    });
  }, [growthRate, synthLv]);

  // Parse 雕纹精绘品级表
  const jinghuiGrades = useMemo(() => {
    const rows = datasets.diaowen_wenke?.tables['雕纹精绘品级与金蚕丝消耗']?.rows || [];
    const list: { name: string; jin: number; ling: number; yb: number; attr: string }[] = [];
    for (const r of rows.slice(1)) {
      if (!r[1]) continue;
      list.push({
        name: r[1],
        jin: parseFloat(r[2]) || 0,
        ling: parseFloat(r[4]) || 0,
        yb: parseFloat(r[5]) || 0,
        attr: r[9] || '0',
      });
    }
    return list;
  }, [datasets]);

  const jinghuiCost = useMemo(() => {
    if (jinghuiGrades.length === 0) return null;
    const start = Math.min(fromGradeIdx, toGradeIdx);
    const end = Math.max(fromGradeIdx, toGradeIdx);
    let jin = 0;
    let ling = 0;
    let yb = 0;
    for (let i = start; i < end; i++) {
      jin += jinghuiGrades[i].jin;
      ling += jinghuiGrades[i].ling;
      yb += jinghuiGrades[i].yb;
    }
    return {
      jin,
      ling,
      yb,
      fromAttr: jinghuiGrades[start]?.attr ?? '0',
      toAttr: jinghuiGrades[end]?.attr ?? '0',
    };
  }, [jinghuiGrades, fromGradeIdx, toGradeIdx]);

  const activeData = datasets[selectedSource];
  const tableKeys = activeData ? Object.keys(activeData.tables) : [];
  const activeTable = activeData?.tables[selectedTableKey] || (tableKeys.length > 0 ? activeData?.tables[tableKeys[0]] : undefined);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Title2 as="h1">装备、雕纹、武魂与宝石</Title2>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'calc' | 'data')}>
        <Tab value="calc">计算工具</Tab>
        <Tab value="data">资料查询</Tab>
      </TabList>

      {loading ? (
        <div style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner label="正在加载装备与养成数据..." />
        </div>
      ) : tab === 'calc' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. 武魂属性计算器 */}
          <Card style={{ padding: '20px 22px', borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Subtitle1>武魂属性计算器</Subtitle1>
              <Badge appearance="tint" color="brand">
                进位取整
              </Badge>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 16 }}>
              <div style={{ width: 200 }}>
                <Label htmlFor="wh-gr" style={{ display: 'block', marginBottom: 6 }}>
                  武魂成长率
                </Label>
                <Input
                  id="wh-gr"
                  type="number"
                  value={growthRate}
                  onChange={(_, d) => setGrowthRate(d.value)}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ width: 220 }}>
                <Label htmlFor="wh-synth" style={{ display: 'block', marginBottom: 6 }}>
                  合成等级（系数 ×{WUHUN_SYNTH_MULT[synthLv]}）
                </Label>
                <Select
                  id="wh-synth"
                  value={String(synthLv)}
                  onChange={(_, d) => setSynthLv(Number(d.value))}
                  style={{ width: '100%' }}
                >
                  {Object.entries(WUHUN_SYNTH_MULT).map(([lv, mult]) => (
                    <option key={lv} value={lv}>
                      合成 {lv} 级（×{mult}）
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div style={{ overflowX: 'auto', border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: tokens.colorNeutralBackground3, textAlign: 'left' }}>
                    <th style={{ padding: '8px 12px' }}>拓展等级</th>
                    <th style={{ padding: '8px 12px' }}>属性攻（取整 / 精确）</th>
                    <th style={{ padding: '8px 12px' }}>抗性 / 减抗（取整 / 精确）</th>
                    <th style={{ padding: '8px 12px' }}>下限（取整 / 精确）</th>
                  </tr>
                </thead>
                <tbody>
                  {wuhunRows.map((r, i) => (
                    <tr
                      key={r.ext}
                      style={{
                        background: i % 2 === 1 ? tokens.colorNeutralBackground2 : 'transparent',
                        borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
                      }}
                    >
                      <td style={{ padding: '7px 12px', fontWeight: 600 }}>{r.ext} 级</td>
                      <td style={{ padding: '7px 12px' }}>
                        <strong style={{ color: tokens.colorBrandForeground1 }}>{r.attrVal}</strong>{' '}
                        <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>({r.attrExact})</Caption1>
                      </td>
                      <td style={{ padding: '7px 12px' }}>
                        <strong style={{ color: tokens.colorBrandForeground1 }}>{r.resVal}</strong>{' '}
                        <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>({r.resExact})</Caption1>
                      </td>
                      <td style={{ padding: '7px 12px' }}>
                        <strong style={{ color: tokens.colorBrandForeground1 }}>{r.lowerVal}</strong>{' '}
                        <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>({r.lowerExact})</Caption1>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 2. 雕纹精绘金蚕丝计算器 */}
          {jinghuiGrades.length > 0 && jinghuiCost && (
            <Card style={{ padding: '20px 22px', borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <Subtitle1>雕纹精绘消耗计算器</Subtitle1>
                <Badge appearance="tint" color="informative">
                  金蚕丝 / 灵蚕丝 / 元宝
                </Badge>
              </div>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 14 }}>
                <div style={{ width: 220 }}>
                  <Label htmlFor="jh-from" style={{ display: 'block', marginBottom: 6 }}>
                    当前品级
                  </Label>
                  <Select
                    id="jh-from"
                    value={String(fromGradeIdx)}
                    onChange={(_, d) => setFromGradeIdx(Number(d.value))}
                    style={{ width: '100%' }}
                  >
                    {jinghuiGrades.map((g, idx) => (
                      <option key={g.name + idx} value={idx}>
                        {g.name}（属性攻 {g.attr}）
                      </option>
                    ))}
                  </Select>
                </div>

                <div style={{ width: 220 }}>
                  <Label htmlFor="jh-to" style={{ display: 'block', marginBottom: 6 }}>
                    目标品级
                  </Label>
                  <Select
                    id="jh-to"
                    value={String(toGradeIdx)}
                    onChange={(_, d) => setToGradeIdx(Number(d.value))}
                    style={{ width: '100%' }}
                  >
                    {jinghuiGrades.map((g, idx) => (
                      <option key={g.name + idx} value={idx}>
                        {g.name}（属性攻 {g.attr}）
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <Badge size="large" appearance="tint" color="brand">
                  需金蚕丝：{jinghuiCost.jin}
                </Badge>
                <Badge size="large" appearance="tint" color="brand">
                  需灵蚕丝：{jinghuiCost.ling}
                </Badge>
                <Badge size="large" appearance="tint" color="warning">
                  灵蚕丝元宝：{jinghuiCost.yb} YB
                </Badge>
                <Badge size="large" appearance="outline" color="subtle">
                  属性攻：{jinghuiCost.fromAttr} → {jinghuiCost.toAttr}
                </Badge>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ padding: '12px 14px', borderRadius: 10, background: tokens.colorNeutralBackground2 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {EQUIP_SOURCES.map((s) => (
                <Button
                  key={s.key}
                  size="small"
                  appearance={selectedSource === s.key ? 'primary' : 'outline'}
                  onClick={() => {
                    setSelectedSource(s.key);
                    const d = datasets[s.key];
                    if (d) setSelectedTableKey(Object.keys(d.tables)[0]);
                  }}
                >
                  {s.label}
                </Button>
              ))}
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

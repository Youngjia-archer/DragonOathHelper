import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Caption1,
  Card,
  Input,
  Label,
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

const SECT_DAMAGE_COEFFS = [
  { name: '少林', ext: 0.0575, int: 0.015, ice: 1, fire: 1, xuan: 1.5, poison: 1 },
  { name: '明教', ext: 0.0575, int: 0.015, ice: 1, fire: 1.5, xuan: 1, poison: 1 },
  { name: '丐帮', ext: 0.0575, int: 0.015, ice: 1, fire: 1.25, xuan: 1, poison: 1.3 },
  { name: '武当', ext: 0.003875, int: 0.07125, ice: 1.25, fire: 1.2, xuan: 1.1, poison: 1 },
  { name: '峨嵋', ext: 0.003875, int: 0.07125, ice: 1.2, fire: 1, xuan: 1.25, poison: 1 },
  { name: '星宿', ext: 0.003875, int: 0.07125, ice: 1, fire: 1, xuan: 1, poison: 1.5 },
  { name: '天龙', ext: 0.04375, int: 0.04375, ice: 1.15, fire: 1.15, xuan: 1.15, poison: 1.15 },
  { name: '天山', ext: 0.0575, int: 0.015, ice: 1.5, fire: 1, xuan: 1, poison: 1 },
  { name: '逍遥', ext: 0.003875, int: 0.07125, ice: 1, fire: 1.3, xuan: 1, poison: 1.25 },
  { name: '曼陀', ext: 0.003875, int: 0.07125, ice: 1, fire: 1, xuan: 1.3, poison: 1.25 },
  { name: '恶人谷', ext: 0.003875, int: 0.07125, ice: 1.25, fire: 1, xuan: 1, poison: 1.3 },
];

interface DailyModuleProps {
  initialTarget?: NavigationTarget | null;
  onTargetConsumed?: () => void;
}

export const DailyModule: React.FC<DailyModuleProps> = ({ initialTarget, onTargetConsumed }) => {
  const [tab, setTab] = useState<'calc' | 'data'>('calc');
  const [lifeData, setLifeData] = useState<SystemFileData | null>(null);
  const [combatData, setCombatData] = useState<SystemFileData | null>(null);
  const [selectedSource, setSelectedSource] = useState<'life' | 'combat'>('life');
  const [selectedTableKey, setSelectedTableKey] = useState<string>('日常活动日程表');
  const [loading, setLoading] = useState(true);

  // 1. 队伍平均等级计算器
  const [teamLevels, setTeamLevels] = useState<string[]>(['106', '89', '75', '80', '89', '60']);

  // 2. 全门派伤害计算器
  const [myExt, setMyExt] = useState('16708');
  const [myInt, setMyInt] = useState('11671');
  const [myIce, setMyIce] = useState('600');
  const [myFire, setMyFire] = useState('726');
  const [myXuan, setMyXuan] = useState('1808');
  const [myPoison, setMyPoison] = useState('105');
  const [myDec, setMyDec] = useState('100');
  const [myLower, setMyLower] = useState('19');
  const [myHuanhun, setMyHuanhun] = useState('15');
  const [tgtExtDef, setTgtExtDef] = useState('8184');
  const [tgtIntDef, setTgtIntDef] = useState('8184');
  const [tgtRes, setTgtRes] = useState('60');

  useEffect(() => {
    Promise.all([getSystemData('life_guild_tasks.json'), getSystemData('combat_sect_calc.json')])
      .then(([l, c]) => {
        setLifeData(l);
        setCombatData(c);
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
      if (lifeData?.tables[initialTarget.highlightName]) {
        setSelectedSource('life');
        setSelectedTableKey(initialTarget.highlightName);
        setTab('data');
      } else if (combatData?.tables[initialTarget.highlightName]) {
        setSelectedSource('combat');
        setSelectedTableKey(initialTarget.highlightName);
        setTab('data');
      }
    }
    onTargetConsumed?.();
  }, [initialTarget, onTargetConsumed, lifeData, combatData]);

  const teamAvg = useMemo(() => {
    const nums = teamLevels.map((s) => parseFloat(s)).filter((n) => !Number.isNaN(n) && n > 0);
    if (nums.length === 0) return { exact: '—', final: '—' };
    const sum4 = nums.reduce((acc, n) => acc + n ** 4, 0);
    const sum3 = nums.reduce((acc, n) => acc + n ** 3, 0);
    const exact = sum4 / sum3;
    return { exact: exact.toFixed(2), final: String(Math.floor(exact)) };
  }, [teamLevels]);

  const damageRows = useMemo(() => {
    const ext = Math.max(0, parseFloat(myExt) || 0);
    const intl = Math.max(0, parseFloat(myInt) || 0);
    const ice = Math.max(0, parseFloat(myIce) || 0);
    const fire = Math.max(0, parseFloat(myFire) || 0);
    const xuan = Math.max(0, parseFloat(myXuan) || 0);
    const poison = Math.max(0, parseFloat(myPoison) || 0);
    const dec = Math.max(0, parseFloat(myDec) || 0);
    const lower = Math.max(0, parseFloat(myLower) || 0);
    const huanhun = Math.max(0, parseFloat(myHuanhun) || 0);
    const defExt = Math.max(0, parseFloat(tgtExtDef) || 0);
    const defInt = Math.max(0, parseFloat(tgtIntDef) || 0);
    const res = Math.max(0, parseFloat(tgtRes) || 0);

    const effRes = Math.max(0, res - dec);
    const effLower = Math.max(0, Math.min(lower, dec - res));
    const attrFactor = (1 - effRes / 100) * (1 + effLower / 100) * (1 + huanhun / 100);

    return SECT_DAMAGE_COEFFS.map((s) => {
      const dExt = ext + defExt > 0 ? (s.ext * ext * ext) / (ext + defExt) : 0;
      const dInt = intl + defInt > 0 ? (s.int * intl * intl) / (intl + defInt) : 0;
      const dIce = ice * s.ice * attrFactor;
      const dFire = fire * s.fire * attrFactor;
      const dXuan = xuan * s.xuan * attrFactor;
      const dPoison = poison * s.poison * attrFactor;
      const total = dExt + dInt + dIce + dFire + dXuan + dPoison;
      return {
        name: s.name,
        dExt: Math.round(dExt),
        dInt: Math.round(dInt),
        dAttr: Math.round(dIce + dFire + dXuan + dPoison),
        total: Math.round(total),
        monster: Math.round(total * 5),
      };
    });
  }, [myExt, myInt, myIce, myFire, myXuan, myPoison, myDec, myLower, myHuanhun, tgtExtDef, tgtIntDef, tgtRes]);

  const activeData = selectedSource === 'life' ? lifeData : combatData;
  const tableKeys = activeData ? Object.keys(activeData.tables) : [];
  const activeTable = activeData?.tables[selectedTableKey] || (tableKeys.length > 0 ? activeData?.tables[tableKeys[0]] : undefined);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Title2 as="h1">日常、帮派与数值计算</Title2>

      <TabList selectedValue={tab} onTabSelect={(_, d) => setTab(d.value as 'calc' | 'data')}>
        <Tab value="calc">计算工具</Tab>
        <Tab value="data">资料查询</Tab>
      </TabList>

      {loading ? (
        <div style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner label="正在加载日常与计算数据..." />
        </div>
      ) : tab === 'calc' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. 队伍平均等级计算器 */}
          <Card style={{ padding: '20px 22px', borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Subtitle1>队伍平均等级计算器</Subtitle1>
              <Badge appearance="tint" color="brand">
                ∑L⁴ / ∑L³
              </Badge>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, marginBottom: 14 }}>
              {teamLevels.map((lv, i) => (
                <div key={i}>
                  <Label htmlFor={`tm-${i}`} style={{ display: 'block', marginBottom: 4 }}>
                    队员 {i + 1}
                  </Label>
                  <Input
                    id={`tm-${i}`}
                    type="number"
                    placeholder="空"
                    value={lv}
                    onChange={(_, d) => {
                      const next = [...teamLevels];
                      next[i] = d.value;
                      setTeamLevels(next);
                    }}
                    style={{ width: '100%' }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge size="large" appearance="tint" color="informative">
                加权平均：{teamAvg.exact}
              </Badge>
              <Badge size="large" appearance="filled" color="brand">
                最终副本队伍等级：{teamAvg.final} 级
              </Badge>
            </div>
          </Card>

          {/* 2. 全门派伤害计算器 */}
          <Card style={{ padding: '20px 22px', borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Subtitle1>全门派伤害计算器</Subtitle1>
              <Badge appearance="tint" color="brand">
                打怪 = PVP总伤害 × 5
              </Badge>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10, marginBottom: 14 }}>
              {[
                ['外功攻击', myExt, setMyExt],
                ['内功攻击', myInt, setMyInt],
                ['冰攻', myIce, setMyIce],
                ['火攻', myFire, setMyFire],
                ['玄攻', myXuan, setMyXuan],
                ['毒攻', myPoison, setMyPoison],
                ['减抗(通用)', myDec, setMyDec],
                ['下限', myLower, setMyLower],
                ['幻魂(%)', myHuanhun, setMyHuanhun],
                ['目标外防', tgtExtDef, setTgtExtDef],
                ['目标内防', tgtIntDef, setTgtIntDef],
                ['目标抗性', tgtRes, setTgtRes],
              ].map(([label, val, setter]) => (
                <div key={label as string}>
                  <Label style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>{label as string}</Label>
                  <Input
                    size="small"
                    type="number"
                    value={val as string}
                    onChange={(_, d) => (setter as React.Dispatch<React.SetStateAction<string>>)(d.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              ))}
            </div>

            <div style={{ overflowX: 'auto', border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: tokens.colorNeutralBackground3, textAlign: 'left' }}>
                    <th style={{ padding: '8px 12px' }}>门派</th>
                    <th style={{ padding: '8px 12px' }}>外功伤害</th>
                    <th style={{ padding: '8px 12px' }}>内功伤害</th>
                    <th style={{ padding: '8px 12px' }}>四属性总伤</th>
                    <th style={{ padding: '8px 12px' }}>PVP 预期总伤害</th>
                    <th style={{ padding: '8px 12px' }}>打怪预期伤害 (×5)</th>
                  </tr>
                </thead>
                <tbody>
                  {damageRows.map((r, i) => (
                    <tr
                      key={r.name}
                      style={{
                        background: i % 2 === 1 ? tokens.colorNeutralBackground2 : 'transparent',
                        borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
                      }}
                    >
                      <td style={{ padding: '7px 12px', fontWeight: 600 }}>{r.name}</td>
                      <td style={{ padding: '7px 12px' }}>{r.dExt}</td>
                      <td style={{ padding: '7px 12px' }}>{r.dInt}</td>
                      <td style={{ padding: '7px 12px' }}>{r.dAttr}</td>
                      <td style={{ padding: '7px 12px', fontWeight: 600 }}>{r.total}</td>
                      <td style={{ padding: '7px 12px', fontWeight: 600, color: tokens.colorBrandForeground1 }}>
                        {r.monster}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Caption1 style={{ color: tokens.colorNeutralForeground3, marginTop: 8, display: 'block' }}>
              注：未计入放大技能（如溪山行旅、指点江山）与暴击加成。
            </Caption1>
          </Card>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ padding: '12px 14px', borderRadius: 10, background: tokens.colorNeutralBackground2 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <Button
                size="small"
                appearance={selectedSource === 'life' ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedSource('life');
                  if (lifeData) setSelectedTableKey(Object.keys(lifeData.tables)[0]);
                }}
              >
                日常、帮派、称号与生活
              </Button>
              <Button
                size="small"
                appearance={selectedSource === 'combat' ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedSource('combat');
                  if (combatData) setSelectedTableKey(Object.keys(combatData.tables)[0]);
                }}
              >
                心法经验、衰减与门派数值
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

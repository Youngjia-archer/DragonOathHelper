import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Card,
  SearchBox,
  Spinner,
  Subtitle1,
  Tab,
  TabList,
  Title2,
  tokens,
} from '@fluentui/react-components';
import { Search20Regular } from '@fluentui/react-icons';
import {
  getSectSkills,
  getSectsIndex,
  getSectWudao,
  getSkillCombatMetaMap,
} from '../services/dataService';
import type {
  NavigationTarget,
  SectSkillsFile,
  SectSummary,
  SectWudaoFile,
  SkillCombatMeta,
} from '../types/data';

interface SkillsModuleProps {
  initialTarget?: NavigationTarget | null;
  onTargetConsumed?: () => void;
}

export const SkillsModule: React.FC<SkillsModuleProps> = ({ initialTarget, onTargetConsumed }) => {
  const [sects, setSects] = useState<SectSummary[]>([]);
  const [selectedSectId, setSelectedSectId] = useState<string>('shaolin');
  const [subTab, setSubTab] = useState<'skills' | 'wudao'>('skills');
  const [selectedLiupaiId, setSelectedLiupaiId] = useState<string>('');
  const [selectedWudaoIndex, setSelectedWudaoIndex] = useState<number>(1);
  const [highlightName, setHighlightName] = useState<string>('');
  const [localFilter, setLocalFilter] = useState<string>('');

  const [skillsData, setSkillsData] = useState<SectSkillsFile | null>(null);
  const [wudaoData, setWudaoData] = useState<SectWudaoFile | null>(null);
  const [combatMeta, setCombatMeta] = useState<Map<string, SkillCombatMeta>>(new Map());
  const [loading, setLoading] = useState<boolean>(true);

  const highlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getSectsIndex().then(setSects).catch(console.error);
    getSkillCombatMetaMap().then(setCombatMeta).catch(console.error);
  }, []);

  // Apply jump target from Home Search
  useEffect(() => {
    if (!initialTarget) return;
    if (initialTarget.sectId) setSelectedSectId(initialTarget.sectId);
    if (initialTarget.subTab) setSubTab(initialTarget.subTab);
    if (initialTarget.liupaiId) setSelectedLiupaiId(initialTarget.liupaiId);
    if (initialTarget.wudaoIndex) setSelectedWudaoIndex(initialTarget.wudaoIndex);
    if (initialTarget.highlightName) {
      setHighlightName(initialTarget.highlightName);
      setLocalFilter('');
    }
    onTargetConsumed?.();
  }, [initialTarget, onTargetConsumed]);

  // Load sect data when selectedSectId changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getSectSkills(selectedSectId), getSectWudao(selectedSectId)])
      .then(([sk, wd]) => {
        if (cancelled) return;
        setSkillsData(sk);
        setWudaoData(wd);
        if (wd.liupai.length > 0 && !wd.liupai.some((l) => l.id === selectedLiupaiId)) {
          setSelectedLiupaiId(wd.liupai[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSectId]);

  // Scroll highlighted element into view
  useEffect(() => {
    if (!highlightName || loading) return;
    const timer = setTimeout(() => {
      highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => clearTimeout(timer);
  }, [highlightName, loading, subTab, selectedLiupaiId, selectedWudaoIndex]);

  const currentSect = useMemo(
    () => sects.find((s) => s.sect_id === selectedSectId),
    [sects, selectedSectId],
  );

  const activeLiupai = useMemo(() => {
    if (!wudaoData) return null;
    return wudaoData.liupai.find((l) => l.id === selectedLiupaiId) || wudaoData.liupai[0] || null;
  }, [wudaoData, selectedLiupaiId]);

  const activeWudaoSet = useMemo(() => {
    if (!activeLiupai) return null;
    return activeLiupai.wudao.find((w) => w.wudao_index === selectedWudaoIndex) || activeLiupai.wudao[0] || null;
  }, [activeLiupai, selectedWudaoIndex]);

  const filteredXinfa = useMemo(() => {
    if (!skillsData) return [];
    const q = localFilter.trim().toLowerCase();
    if (!q) return skillsData.xinfa;
    return skillsData.xinfa
      .map((xf) => ({
        ...xf,
        skills: xf.skills.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.summary.toLowerCase().includes(q) ||
            xf.name.toLowerCase().includes(q),
        ),
      }))
      .filter((xf) => xf.skills.length > 0);
  }, [skillsData, localFilter]);

  const formatRateLabel = (label: string, val: string) => {
    if (val === '-1') return `${label}: 按属性公式`;
    if (val === '100') return `${label}: 必中/必暴`;
    if (val === '0') return `${label}: 不暴击`;
    return `${label}: ${val}%`;
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header & Sect Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title2 as="h1" style={{ display: 'block', marginBottom: 4 }}>
            门派技能与武道修行
          </Title2>
          <Caption1 style={{ color: tokens.colorNeutralForeground2 }}>
            {currentSect
              ? `${currentSect.sect_name} · ${currentSect.xinfa_count} 心法 · ${currentSect.skill_count} 技能 · 2 流派 × 武道一至四（共 ${currentSect.wudao_node_count} 节点）`
              : '收录全部十三大门派技能与武道一至四重数据'}
          </Caption1>
        </div>

        <SearchBox
          placeholder="在当前门派内筛选技能..."
          value={localFilter}
          onChange={(_, data) => {
            setLocalFilter(data.value);
            setHighlightName('');
          }}
          contentBefore={<Search20Regular />}
          style={{ width: 260 }}
        />
      </div>

      {/* 13 Sects Bar */}
      <Card
        style={{
          padding: '12px 14px',
          borderRadius: 10,
          border: `1px solid ${tokens.colorNeutralStroke2}`,
          background: tokens.colorNeutralBackground2,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {sects.map((sect) => {
            const active = sect.sect_id === selectedSectId;
            return (
              <Button
                key={sect.sect_id}
                size="small"
                appearance={active ? 'primary' : 'subtle'}
                onClick={() => {
                  setSelectedSectId(sect.sect_id);
                  setHighlightName('');
                }}
              >
                {sect.sect_name}
              </Button>
            );
          })}
        </div>
      </Card>

      {/* Sub-tabs: 门派技能 | 武道修行 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <TabList
          selectedValue={subTab}
          onTabSelect={(_, data) => {
            setSubTab(data.value as 'skills' | 'wudao');
            setHighlightName('');
          }}
        >
          <Tab value="skills">门派技能（{skillsData ? skillsData.xinfa.reduce((s, x) => s + x.skills.length, 0) : 0}）</Tab>
          <Tab value="wudao">武道修行（武道一 ~ 武道四）</Tab>
        </TabList>

        {highlightName && (
          <Badge appearance="tint" color="brand" style={{ padding: '4px 10px' }}>
            已定位：{highlightName}
          </Badge>
        )}
      </div>

      {loading ? (
        <div style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner label="正在加载门派数据..." />
        </div>
      ) : subTab === 'skills' ? (
        /* ==================== 门派技能 ==================== */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filteredXinfa.length === 0 ? (
            <Card style={{ padding: 28, textAlign: 'center' }}>
              <Body1 style={{ color: tokens.colorNeutralForeground3 }}>当前门派中没有匹配 “{localFilter}” 的技能。</Body1>
            </Card>
          ) : (
            filteredXinfa.map((xf) => (
              <Card
                key={xf.name}
                style={{
                  padding: '18px 20px',
                  borderRadius: 10,
                  border: `1px solid ${tokens.colorNeutralStroke2}`,
                }}
              >
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Subtitle1>{xf.name}</Subtitle1>
                    <Badge appearance="tint" color="subtle">
                      {xf.skills.length} 技能
                    </Badge>
                  </div>
                  {xf.description && (
                    <Caption1 style={{ color: tokens.colorNeutralForeground2, display: 'block' }}>
                      {xf.description}
                    </Caption1>
                  )}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
                    gap: 12,
                  }}
                >
                  {xf.skills.map((sk) => {
                    const isHighlighted = highlightName === sk.name;
                    const meta = combatMeta.get(sk.name);
                    return (
                      <div
                        key={sk.name}
                        ref={isHighlighted ? highlightRef : undefined}
                        className={isHighlighted ? 'jump-highlight' : undefined}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 8,
                          border: `1px solid ${tokens.colorNeutralStroke2}`,
                          background: tokens.colorNeutralBackground2,
                          display: 'flex',
                          gap: 12,
                          alignItems: 'flex-start',
                        }}
                      >
                        {sk.icon_local ? (
                          <img
                            src={`./${sk.icon_local}`}
                            alt={sk.name}
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 8,
                              objectFit: 'cover',
                              flexShrink: 0,
                              border: `1px solid ${tokens.colorNeutralStroke1}`,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 8,
                              background: tokens.colorNeutralBackground3,
                              flexShrink: 0,
                            }}
                          />
                        )}

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{sk.name}</span>
                            {sk.summary && (
                              <Badge size="small" appearance="tint" color="brand">
                                {sk.summary}
                              </Badge>
                            )}
                          </div>

                          {meta && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                              <Badge size="small" appearance="outline" color="subtle">
                                动作 {meta.actionTimeMs}ms
                              </Badge>
                              <Badge size="small" appearance="outline" color="subtle">
                                {formatRateLabel('命中', meta.hitRate)}
                              </Badge>
                              <Badge size="small" appearance="outline" color="subtle">
                                {formatRateLabel('会心', meta.critRate)}
                              </Badge>
                            </div>
                          )}

                          <Caption1
                            style={{
                              color: tokens.colorNeutralForeground2,
                              lineHeight: '1.5',
                              whiteSpace: 'pre-line',
                              display: 'block',
                            }}
                          >
                            {sk.description}
                          </Caption1>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        /* ==================== 武道修行（武道一~四 × 四重） ==================== */
        wudaoData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 2 流派 cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 12 }}>
              {wudaoData.liupai.map((lp) => {
                const isSelected = activeLiupai?.id === lp.id;
                const passiveHighlight = highlightName === lp.passive.name;
                return (
                  <Card
                    key={lp.id}
                    ref={passiveHighlight ? highlightRef : undefined}
                    className={passiveHighlight ? 'jump-highlight' : undefined}
                    onClick={() => setSelectedLiupaiId(lp.id)}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      border: isSelected
                        ? `2px solid ${tokens.colorBrandStroke1}`
                        : `1px solid ${tokens.colorNeutralStroke2}`,
                      background: isSelected ? tokens.colorBrandBackground2 : tokens.colorNeutralBackground2,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      {lp.passive.icon_local && (
                        <img
                          src={`./${lp.passive.icon_local}`}
                          alt={lp.passive.name}
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 8,
                            objectFit: 'cover',
                            flexShrink: 0,
                            border: `1px solid ${tokens.colorNeutralStroke1}`,
                          }}
                        />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                          <Subtitle1>{lp.name}</Subtitle1>
                          {lp.feature && (
                            <Badge size="small" appearance="tint" color="informative">
                              {lp.feature}
                            </Badge>
                          )}
                          <Badge size="small" appearance="tint" color="brand">
                            被动：{lp.passive.name}
                          </Badge>
                        </div>
                        <Caption1 style={{ color: tokens.colorNeutralForeground2, lineHeight: '1.45', display: 'block' }}>
                          {lp.passive.description}
                        </Caption1>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* 武道一 ~ 武道四 selector */}
            {activeLiupai && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Caption1 style={{ color: tokens.colorNeutralForeground2, fontWeight: 600 }}>选择武道：</Caption1>
                <TabList
                  appearance="subtle"
                  selectedValue={String(selectedWudaoIndex)}
                  onTabSelect={(_, data) => {
                    setSelectedWudaoIndex(Number(data.value));
                    setHighlightName('');
                  }}
                >
                  {activeLiupai.wudao.map((w) => (
                    <Tab key={w.wudao_index} value={String(w.wudao_index)}>
                      {w.wudao_name}
                    </Tab>
                  ))}
                </TabList>
              </div>
            )}

            {/* 四重 (第一重 ~ 第四重) */}
            {activeWudaoSet && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeWudaoSet.tiers.map((tier) => (
                  <Card
                    key={tier.tier}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 10,
                      border: `1px solid ${tokens.colorNeutralStroke2}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <Badge appearance="filled" color="brand">
                        {tier.tier_name}
                      </Badge>
                      <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>
                        本重共 {tier.nodes.length} 个武道节点（同重通常择一修行）
                      </Caption1>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${Math.min(tier.nodes.length, 3)}, minmax(240px, 1fr))`,
                        gap: 12,
                      }}
                    >
                      {tier.nodes.map((node) => {
                        const isHighlighted = highlightName === node.name;
                        return (
                          <div
                            key={node.name}
                            ref={isHighlighted ? highlightRef : undefined}
                            className={isHighlighted ? 'jump-highlight' : undefined}
                            style={{
                              padding: '12px 14px',
                              borderRadius: 8,
                              border: `1px solid ${tokens.colorNeutralStroke2}`,
                              background: tokens.colorNeutralBackground2,
                              display: 'flex',
                              gap: 12,
                              alignItems: 'flex-start',
                            }}
                          >
                            {node.icon_local ? (
                              <img
                                src={`./${node.icon_local}`}
                                alt={node.name}
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  flexShrink: 0,
                                  border: `1px solid ${tokens.colorNeutralStroke1}`,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: '50%',
                                  background: tokens.colorNeutralBackground3,
                                  flexShrink: 0,
                                }}
                              />
                            )}

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 3 }}>{node.name}</div>
                              {node.requirement && (
                                <Badge
                                  size="small"
                                  appearance="tint"
                                  color="warning"
                                  style={{ marginBottom: 5, display: 'inline-flex' }}
                                >
                                  {node.requirement}
                                </Badge>
                              )}
                              <Caption1
                                style={{
                                  color: tokens.colorNeutralForeground2,
                                  lineHeight: '1.5',
                                  display: 'block',
                                }}
                              >
                                {node.description}
                              </Caption1>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};

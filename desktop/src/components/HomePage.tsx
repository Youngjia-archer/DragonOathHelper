import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Body1,
  Caption1,
  Card,
  SearchBox,
  Subtitle1,
  Title1,
  Title3,
  tokens,
} from '@fluentui/react-components';
import {
  AnimalCat24Regular,
  CalendarLtr24Regular,
  Crown24Regular,
  Search24Regular,
  Shield24Regular,
  Sparkle24Regular,
} from '@fluentui/react-icons';
import { getSearchIndex, getSectsIndex, searchItems } from '../services/dataService';
import type { NavigationTarget, SearchResultItem, SectSummary } from '../types/data';

interface HomePageProps {
  onNavigate: (target: NavigationTarget) => void;
}

const HOT_QUERIES = ['清心普善咒', '昆仑', '慕容', '凌波微步', '移花接木', '杀意凝锋', '珍兽', '雕纹'];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchResultItem[]>([]);
  const [sects, setSects] = useState<SectSummary[]>([]);

  useEffect(() => {
    getSectsIndex().then(setSects).catch(console.error);
    getSearchIndex().then(setIndex).catch(console.error);
  }, []);

  const results = useMemo(() => searchItems(index, query, 24), [index, query]);

  const totalSkills = useMemo(() => sects.reduce((s, x) => s + x.skill_count, 0), [sects]);
  const totalWudao = useMemo(() => sects.reduce((s, x) => s + x.wudao_node_count, 0), [sects]);

  const modules = [
    {
      page: 'skills' as const,
      title: '技能与武道',
      desc: `十三大门派 · ${totalSkills || 331} 个门派技能 · ${totalWudao || 1040} 个武道节点（一至四重）`,
      icon: <Sparkle24Regular />,
      badge: '已就绪',
      color: 'brand' as const,
    },
    {
      page: 'pets' as const,
      title: '珍兽与兽魂',
      desc: '资质计算器、成长率查询、性格技能概率、悟性提升、兽魂升阶与融魂比例',
      icon: <AnimalCat24Regular />,
      badge: '数据已入库',
      color: 'subtle' as const,
    },
    {
      page: 'equipment' as const,
      title: '装备与强化',
      desc: '手工概率、雕纹精绘金蚕丝、纹刻收益、武魂属性计算器、七情刃与宝石打法',
      icon: <Shield24Regular />,
      badge: '数据已入库',
      color: 'subtle' as const,
    },
    {
      page: 'dungeons' as const,
      title: '副本与 BOSS',
      desc: '新老副本 BOSS 详细属性、会防血量汇总、BOSS 刷新时间表、材料与奇物掉落',
      icon: <Crown24Regular />,
      badge: '数据已入库',
      color: 'subtle' as const,
    },
    {
      page: 'daily' as const,
      title: '日常与生活',
      desc: '日常日程表、帮派建设指南、称号属性加成、跑商路线、漕运与藏宝图机制',
      icon: <CalendarLtr24Regular />,
      badge: '数据已入库',
      color: 'subtle' as const,
    },
  ];

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Hero + Global Search */}
      <Card
        style={{
          padding: '28px 32px',
          background: tokens.colorNeutralBackground2,
          border: `1px solid ${tokens.colorNeutralStroke2}`,
          borderRadius: 12,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <Title1 as="h1" style={{ display: 'block', marginBottom: 4 }}>
              经典怀旧·新天龙八部助手
            </Title1>
            <Body1 style={{ color: tokens.colorNeutralForeground2 }}>
              基于官网资料库与整理工具包构建，支持跨门派技能、武道一至四重及系统数据全局检索。
            </Body1>
          </div>

          <div style={{ position: 'relative' }}>
            <SearchBox
              size="large"
              appearance="outline"
              placeholder="全局搜索：门派名称、技能（如 清心普善咒）、武道（如 杀意凝锋）、珍兽、雕纹..."
              value={query}
              onChange={(_, data) => setQuery(data.value)}
              contentBefore={<Search24Regular />}
              style={{ width: '100%' }}
            />
          </div>

          {/* Quick search tags */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>热门搜索：</Caption1>
            {HOT_QUERIES.map((tag) => (
              <Badge
                key={tag}
                appearance="tint"
                color="informative"
                style={{ cursor: 'pointer', padding: '4px 10px' }}
                onClick={() => setQuery(tag)}
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Search Results */}
      {query.trim() && (
        <Card
          style={{
            padding: 20,
            borderRadius: 12,
            border: `1px solid ${tokens.colorNeutralStroke2}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Subtitle1>
              搜索结果（{results.length}
              {results.length === 24 ? '+' : ''}）
            </Subtitle1>
            <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>点击任意条目直接跳转到对应界面</Caption1>
          </div>

          {results.length === 0 ? (
            <Body1 style={{ color: tokens.colorNeutralForeground3, padding: '16px 0' }}>
              未找到与 “{query}” 匹配的内容，请尝试门派名、技能名或武道节点名。
            </Body1>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 10,
              }}
            >
              {results.map((item) => (
                <Card
                  key={item.id}
                  onClick={() => onNavigate(item.target)}
                  style={{
                    padding: '12px 14px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderRadius: 8,
                    border: `1px solid ${tokens.colorNeutralStroke2}`,
                  }}
                >
                  {item.iconLocal ? (
                    <img
                      src={`./${item.iconLocal}`}
                      alt={item.title}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 8,
                        objectFit: 'cover',
                        flexShrink: 0,
                        border: `1px solid ${tokens.colorNeutralStroke2}`,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: tokens.colorBrandBackground2,
                        color: tokens.colorBrandForeground1,
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      {item.title.slice(0, 1)}
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{item.title}</span>
                      <Badge size="small" appearance="tint" color={item.category === '门派技能' ? 'brand' : 'informative'}>
                        {item.category}
                      </Badge>
                    </div>
                    <Caption1
                      style={{
                        color: tokens.colorNeutralForeground2,
                        display: 'block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.subtitle}
                    </Caption1>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 5 Main Modules Grid */}
      <div>
        <Title3 as="h2" style={{ marginBottom: 14, display: 'block' }}>
          功能模块
        </Title3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 14,
          }}
        >
          {modules.map((mod) => (
            <Card
              key={mod.page}
              onClick={() => onNavigate({ page: mod.page })}
              style={{
                padding: '18px 20px',
                borderRadius: 10,
                cursor: 'pointer',
                border: `1px solid ${tokens.colorNeutralStroke2}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: mod.color === 'brand' ? tokens.colorBrandBackground2 : tokens.colorNeutralBackground3,
                      color: mod.color === 'brand' ? tokens.colorBrandForeground1 : tokens.colorNeutralForeground2,
                    }}
                  >
                    {mod.icon}
                  </div>
                  <Subtitle1>{mod.title}</Subtitle1>
                </div>
                <Badge appearance="tint" color={mod.color === 'brand' ? 'success' : 'subtle'}>
                  {mod.badge}
                </Badge>
              </div>
              <Caption1 style={{ color: tokens.colorNeutralForeground2, lineHeight: '1.5' }}>{mod.desc}</Caption1>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

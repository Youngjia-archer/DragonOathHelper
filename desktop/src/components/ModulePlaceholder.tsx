import React from 'react';
import { Badge, Body1, Caption1, Card, Title2, tokens } from '@fluentui/react-components';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  dataFiles: string[];
  plannedFeatures: string[];
}

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({
  title,
  description,
  dataFiles,
  plannedFeatures,
}) => {
  return (
    <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Title2 as="h1">{title}</Title2>
          <Badge appearance="tint" color="informative">
            基础数据已入库 · 待开发界面
          </Badge>
        </div>
        <Body1 style={{ color: tokens.colorNeutralForeground2 }}>{description}</Body1>
      </div>

      <Card style={{ padding: 20, borderRadius: 10, border: `1px solid ${tokens.colorNeutralStroke2}` }}>
        <Body1 style={{ fontWeight: 600, marginBottom: 10, display: 'block' }}>已就绪的底层数据文件</Body1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {dataFiles.map((f) => (
            <Badge key={f} appearance="outline" color="brand">
              {f}
            </Badge>
          ))}
        </div>

        <Body1 style={{ fontWeight: 600, marginBottom: 8, display: 'block' }}>规划功能</Body1>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {plannedFeatures.map((feat) => (
            <li key={feat}>
              <Caption1 style={{ color: tokens.colorNeutralForeground2, fontSize: 13 }}>{feat}</Caption1>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

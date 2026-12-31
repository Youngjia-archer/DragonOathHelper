import React, { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Caption1,
  Card,
  SearchBox,
  Subtitle1,
  tokens,
} from '@fluentui/react-components';
import { ChevronLeft16Regular, ChevronRight16Regular, Search20Regular } from '@fluentui/react-icons';
import type { SystemTableData } from '../types/data';

interface SystemTableViewerProps {
  title: string;
  table: SystemTableData;
  pageSize?: number;
}

export const SystemTableViewer: React.FC<SystemTableViewerProps> = ({
  title,
  table,
  pageSize = 60,
}) => {
  const [filter, setFilter] = useState('');
  const [pageIdx, setPageIdx] = useState(0);

  const filteredRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return table.rows;
    return table.rows.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)));
  }, [table.rows, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const visibleRows = useMemo(
    () => filteredRows.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [filteredRows, safePage, pageSize],
  );

  const maxCols = useMemo(
    () => visibleRows.reduce((m, r) => Math.max(m, r.length), 1),
    [visibleRows],
  );

  // Detect "名称" column to pin horizontally while scrolling
  const stickyColIdx = useMemo(() => {
    for (const row of table.rows.slice(0, 3)) {
      const exact = row.findIndex((c) => c.trim() === '名称');
      if (exact !== -1) return exact;
    }
    for (const row of table.rows.slice(0, 3)) {
      const partial = row.findIndex((c) => c.includes('名称') || c.includes('名字'));
      if (partial !== -1) return partial;
    }
    return 0;
  }, [table.rows]);

  return (
    <Card
      style={{
        padding: '16px 18px',
        borderRadius: 10,
        border: `1px solid ${tokens.colorNeutralStroke2}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Subtitle1>{title}</Subtitle1>
          <Badge size="small" appearance="tint" color="informative">
            {table.source_date}
          </Badge>
          <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>
            共 {filteredRows.length} 行
          </Caption1>
        </div>

        <SearchBox
          size="small"
          placeholder="关键词筛选..."
          value={filter}
          onChange={(_, d) => {
            setFilter(d.value);
            setPageIdx(0);
          }}
          contentBefore={<Search20Regular />}
          style={{ width: 220 }}
        />
      </div>

      <div
        className="scroll-thin"
        style={{
          overflowX: 'auto',
          border: `1px solid ${tokens.colorNeutralStroke2}`,
          borderRadius: 8,
          background: tokens.colorNeutralBackground1,
        }}
      >
        <table
          style={{
            width: 'max-content',
            minWidth: '100%',
            borderCollapse: 'separate',
            borderSpacing: 0,
            fontSize: 13,
          }}
        >
          <tbody>
            {visibleRows.map((row, rIdx) => {
              const isHeaderLike = safePage === 0 && rIdx <= 1 && row.length > 1;
              const rowBg = isHeaderLike
                ? tokens.colorNeutralBackground3
                : rIdx % 2 === 1
                  ? tokens.colorNeutralBackground2
                  : tokens.colorNeutralBackground1;

              return (
                <tr
                  key={`${safePage}-${rIdx}`}
                  style={{
                    background: rowBg,
                    fontWeight: isHeaderLike ? 600 : 400,
                  }}
                >
                  {Array.from({ length: maxCols }).map((_, cIdx) => {
                    const isSticky = cIdx === stickyColIdx && maxCols > 3;
                    const cellText = row[cIdx] ?? '';
                    const isLongText = cellText.length > 28;
                    return (
                      <td
                        key={cIdx}
                        style={{
                          padding: '8px 14px',
                          borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
                          borderRight: cIdx < maxCols - 1 ? `1px solid ${tokens.colorNeutralStroke2}` : 'none',
                          whiteSpace: isLongText ? 'pre-wrap' : 'nowrap',
                          minWidth: isLongText ? 260 : 100,
                          maxWidth: isLongText ? 460 : undefined,
                          verticalAlign: 'top',
                          lineHeight: '1.45',
                          ...(isSticky
                            ? {
                                position: 'sticky',
                                left: 0,
                                zIndex: 2,
                                background: rowBg,
                                boxShadow: '2px 0 6px rgba(0, 0, 0, 0.08)',
                                fontWeight: 600,
                              }
                            : {}),
                        }}
                      >
                        {cellText}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
          <Caption1 style={{ color: tokens.colorNeutralForeground2 }}>
            第 {safePage + 1} / {totalPages} 页
          </Caption1>
          <Button
            size="small"
            icon={<ChevronLeft16Regular />}
            disabled={safePage === 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
          >
            上一页
          </Button>
          <Button
            size="small"
            icon={<ChevronRight16Regular />}
            iconPosition="after"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
          >
            下一页
          </Button>
        </div>
      )}
    </Card>
  );
};

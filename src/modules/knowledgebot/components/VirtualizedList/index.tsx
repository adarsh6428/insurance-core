/**
 * VirtualizedList - Efficient rendering for large lists using react-window v2
 *
 * Use this component when rendering 100+ items that would cause performance issues.
 * For smaller lists, regular .map() is fine and simpler.
 */
import React, { useCallback } from 'react';
import { List, useDynamicRowHeight } from 'react-window';
import type { RowComponentProps } from 'react-window';

// Fixed height item list
interface VirtualizedListProps<T> {
  /** Items to render */
  items: T[];
  /** Height of each item in pixels */
  itemHeight: number;
  /** Total height of the list container */
  height: number;
  /** Width of the list (default: 100%) */
  width?: number | string;
  /** Render function for each item */
  renderItem: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  /** Key extractor */
  keyExtractor: (item: T, index: number) => string | number;
  /** Additional class name */
  className?: string;
  /** Overscan count (items to render outside visible area) */
  overscanCount?: number;
}

interface RowProps<T> {
  items: T[];
  renderItem: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string | number;
}

function Row<T>({ index, style, items, renderItem, keyExtractor }: RowComponentProps<RowProps<T>>) {
  const item = items[index];
  return (
    <div style={style} key={keyExtractor(item, index)}>
      {renderItem(item, index, style)}
    </div>
  );
}

export function VirtualizedList<T>({
  items,
  itemHeight,
  height,
  width = '100%',
  renderItem,
  keyExtractor,
  className,
  overscanCount = 5,
}: VirtualizedListProps<T>) {
  const RowComponent = useCallback(
    (props: RowComponentProps<RowProps<T>>) => (
      <Row {...props} items={items} renderItem={renderItem} keyExtractor={keyExtractor} />
    ),
    [items, renderItem, keyExtractor]
  );

  return (
    <List
      defaultHeight={height}
      style={{ width }}
      rowCount={items.length}
      rowHeight={itemHeight}
      overscanCount={overscanCount}
      className={className}
      rowComponent={RowComponent}
      rowProps={{ items, renderItem, keyExtractor }}
    />
  );
}

// Variable height item list using dynamic row heights
interface VariableVirtualizedListProps<T> {
  /** Items to render */
  items: T[];
  /** Default/estimated height of each item */
  estimatedItemHeight: number;
  /** Total height of the list container */
  height: number;
  /** Width of the list (default: 100%) */
  width?: number | string;
  /** Render function for each item */
  renderItem: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  /** Key extractor */
  keyExtractor: (item: T, index: number) => string | number;
  /** Additional class name */
  className?: string;
  /** Overscan count */
  overscanCount?: number;
}

export function VariableVirtualizedList<T>({
  items,
  estimatedItemHeight,
  height,
  width = '100%',
  renderItem,
  keyExtractor,
  className,
  overscanCount = 5,
}: VariableVirtualizedListProps<T>) {
  const dynamicRowHeight = useDynamicRowHeight({
    defaultRowHeight: estimatedItemHeight,
    key: items.length.toString(),
  });

  const RowComponent = useCallback(
    (props: RowComponentProps<RowProps<T>>) => (
      <Row {...props} items={items} renderItem={renderItem} keyExtractor={keyExtractor} />
    ),
    [items, renderItem, keyExtractor]
  );

  return (
    <List
      defaultHeight={height}
      style={{ width }}
      rowCount={items.length}
      rowHeight={dynamicRowHeight}
      overscanCount={overscanCount}
      className={className}
      rowComponent={RowComponent}
      rowProps={{ items, renderItem, keyExtractor }}
    />
  );
}

export default VirtualizedList;

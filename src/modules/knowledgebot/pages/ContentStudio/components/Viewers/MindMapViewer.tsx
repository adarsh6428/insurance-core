/**
 * MindMapViewer - Tree structure mind map viewer
 * Features: Hierarchical node display, color-coded levels
 */
import React from 'react';
import { GitBranch } from 'lucide-react';
import type { MindMap } from '../../../../types';

interface MindMapViewerProps {
  data: MindMap;
}

export const MindMapViewer: React.FC<MindMapViewerProps> = ({ data }) => {
  // Find root node and build tree structure
  const rootNode = data.nodes.find((n) => n.id === data.rootid) || data.nodes.find((n) => n.type === 'root');

  const getChildren = (parentId: string) => {
    const childEdges = data.edges.filter((e) => e.source === parentId);
    return childEdges.map((edge) => data.nodes.find((n) => n.id === edge.target)).filter(Boolean);
  };

  const renderNode = (node: (typeof data.nodes)[0], level: number = 0) => {
    const children = getChildren(node.id);
    const colors =
      level === 0
        ? 'bg-cyan-500 dark:bg-cyan-600 text-white'
        : level === 1
          ? 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300'
          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300';

    return (
      <div key={node.id} className={`${level > 0 ? 'ml-6' : ''}`}>
        <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg ${colors} mb-2`}>
          <GitBranch className="w-4 h-4" />
          <span className="font-medium">{node.label}</span>
        </div>
        {node.description && (
          <p className="ml-6 mb-2 text-sm text-slate-500 dark:text-slate-400">{node.description}</p>
        )}
        {children.length > 0 && (
          <div className="border-l-2 border-cyan-200 dark:border-cyan-800 ml-2 pl-2">
            {children.map((child) => child && renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return <div className="max-h-[60vh] overflow-y-auto pr-2">{rootNode && renderNode(rootNode)}</div>;
};

export default MindMapViewer;

import { memo } from 'react';
import { type Node, type NodeProps } from '@xyflow/react';

export interface NamespaceNodeData extends Record<string, unknown> {
  namespace: string;
  resourceCount: number;
  width: number;
  height: number;
}

export type NamespaceNode = Node<NamespaceNodeData, 'namespace'>;

function NamespaceNodeComponent({ data }: NodeProps<NamespaceNode>) {
  return (
    <div
      className="bg-slate-100/50 border-2 border-dashed border-slate-300 rounded-lg"
      style={{ width: data.width, height: data.height }}
    >
      <div className="px-3 py-1.5 border-b border-dashed border-slate-300 bg-slate-200/50 rounded-t-lg">
        <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
          ns: {data.namespace}
        </span>
        <span className="text-xs text-slate-500 ml-2">
          ({data.resourceCount} resources)
        </span>
      </div>
    </div>
  );
}

export const NamespaceNode = memo(NamespaceNodeComponent);

import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { getKindColor } from '@/lib/kindColors';
import type { K8sResource } from '@/types';

export interface ResourceNodeData extends Record<string, unknown> {
  resource: K8sResource;
  label: string;
}

export type ResourceNode = Node<ResourceNodeData, 'resource'>;

function ResourceNodeComponent({ data, selected }: NodeProps<ResourceNode>) {
  const { resource } = data;
  const colors = getKindColor(resource.kind);
  const namespace = resource.metadata.namespace;

  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg border-2 shadow-sm min-w-[180px] transition-shadow',
        colors.bg,
        colors.border,
        selected && 'shadow-lg ring-2 ring-offset-2 ring-blue-400'
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-gray-400 !w-3 !h-3"
      />
      <div className="flex flex-col gap-1">
        <span
          className={cn(
            'text-[10px] font-semibold uppercase tracking-wider',
            colors.text
          )}
        >
          {resource.kind}
        </span>
        <span className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
          {resource.metadata.name}
        </span>
        {namespace && (
          <span className="text-xs text-gray-500 truncate">
            ns: {namespace}
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-gray-400 !w-3 !h-3"
      />
    </div>
  );
}

export const ResourceNode = memo(ResourceNodeComponent);

import { useCallback, useMemo, useState, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type OnSelectionChangeParams,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { ResourceNode as ResourceNodeComponent, type ResourceNode } from './nodes/ResourceNode';
import { NamespaceNode as NamespaceNodeComponent, type NamespaceNode } from './nodes/NamespaceNode';
import { DetailsPanel } from './DetailsPanel';
import { buildGraphFromResources } from '@/lib/graphLayout';
import { getKindColor } from '@/lib/kindColors';
import type { GatewayApiResources, K8sResource } from '@/types';

type GraphNode = ResourceNode | NamespaceNode;

const nodeTypes = {
  resource: ResourceNodeComponent,
  namespace: NamespaceNodeComponent,
};

interface GatewayGraphProps {
  resources: GatewayApiResources;
}

export function GatewayGraph({ resources }: GatewayGraphProps) {
  const [selectedResource, setSelectedResource] = useState<K8sResource | null>(null);

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => buildGraphFromResources(resources),
    [resources]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes and edges when resources change
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes }: OnSelectionChangeParams) => {
      if (selectedNodes.length > 0) {
        const node = selectedNodes[0];
        // Only show details for resource nodes, not namespace nodes
        if (node.type === 'resource') {
          const resourceNode = node as ResourceNode;
          setSelectedResource(resourceNode.data.resource);
        } else {
          setSelectedResource(null);
        }
      } else {
        setSelectedResource(null);
      }
    },
    []
  );

  const handleCloseDetails = useCallback(() => {
    setSelectedResource(null);
  }, []);

  const getNodeColor = useCallback((node: Node) => {
    if (node.type === 'namespace') {
      return '#e2e8f0'; // Slate color for namespace nodes
    }
    const resourceNode = node as ResourceNode;
    return getKindColor(resourceNode.data.resource.kind).hex;
  }, []);

  return (
    <div className="flex h-full">
      <div className="flex-1 relative">
        <ReactFlow<GraphNode>
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onSelectionChange={onSelectionChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.1}
          maxZoom={2}
        >
          <Background color="#e2e8f0" gap={16} />
          <Controls />
          <MiniMap
            nodeColor={getNodeColor}
            maskColor="rgb(241, 245, 249, 0.7)"
          />
        </ReactFlow>
      </div>
      {selectedResource && (
        <DetailsPanel resource={selectedResource} onClose={handleCloseDetails} />
      )}
    </div>
  );
}

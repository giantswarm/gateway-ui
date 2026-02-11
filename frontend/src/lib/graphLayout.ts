import dagre from 'dagre';
import type { Edge } from '@xyflow/react';
import type { GatewayApiResources, K8sResource, ParentReference, HTTPRouteRule, GatewayListener } from '@/types';
import type { ResourceNode, ResourceNodeData } from '@/components/nodes/ResourceNode';
import type { NamespaceNode, NamespaceNodeData } from '@/components/nodes/NamespaceNode';

const NODE_WIDTH = 200;
const NODE_HEIGHT = 80;
const NAMESPACE_PADDING_X = 20;
const NAMESPACE_PADDING_Y = 40;
const NAMESPACE_HEADER_HEIGHT = 32;

type GraphNode = ResourceNode | NamespaceNode;

function getResourceId(resource: K8sResource): string {
  const ns = resource.metadata.namespace || '_cluster_';
  return `${resource.kind}/${ns}/${resource.metadata.name}`;
}

function getNamespaceNodeId(namespace: string): string {
  return `namespace/${namespace}`;
}

function getServiceId(namespace: string | undefined, name: string): string {
  return `Service/${namespace || 'default'}/${name}`;
}

function getGatewayId(namespace: string | undefined, name: string): string {
  return `Gateway/${namespace || 'default'}/${name}`;
}

function getGatewayClassId(name: string): string {
  return `GatewayClass/_cluster_/${name}`;
}

export function buildGraphFromResources(resources: GatewayApiResources): {
  nodes: GraphNode[];
  edges: Edge[];
} {
  const resourceNodes: ResourceNode[] = [];
  const edges: Edge[] = [];
  const nodeIds = new Set<string>();
  const namespaceResources = new Map<string, ResourceNode[]>();

  // Helper to add a resource node
  const addNode = (resource: K8sResource) => {
    const id = getResourceId(resource);
    if (!nodeIds.has(id)) {
      nodeIds.add(id);
      const namespace = resource.metadata.namespace;
      const data: ResourceNodeData = {
        resource,
        label: resource.metadata.name,
      };
      const node: ResourceNode = {
        id,
        type: 'resource',
        position: { x: 0, y: 0 },
        data,
        // Set parentId for namespaced resources
        ...(namespace ? { parentId: getNamespaceNodeId(namespace) } : {}),
      };
      resourceNodes.push(node);

      // Track resources by namespace for later
      if (namespace) {
        if (!namespaceResources.has(namespace)) {
          namespaceResources.set(namespace, []);
        }
        namespaceResources.get(namespace)!.push(node);
      }
    }
    return id;
  };

  // Helper to add an edge
  const addEdge = (sourceId: string, targetId: string, label?: string) => {
    const edgeId = `${sourceId}->${targetId}`;
    if (!edges.some((e) => e.id === edgeId)) {
      edges.push({
        id: edgeId,
        source: sourceId,
        target: targetId,
        label,
        animated: false,
        style: { stroke: '#64748b' },
      });
    }
  };

  // Add GatewayClasses (cluster-scoped, no namespace)
  for (const gc of resources.gatewayClasses) {
    addNode(gc);
  }

  // Add Gateways and link to GatewayClasses
  for (const gw of resources.gateways) {
    const gwId = addNode(gw);
    const spec = gw.spec as { gatewayClassName?: string; listeners?: GatewayListener[] } | undefined;
    const gatewayClassName = spec?.gatewayClassName;
    if (gatewayClassName) {
      const gcId = getGatewayClassId(gatewayClassName);
      if (nodeIds.has(gcId)) {
        addEdge(gcId, gwId);
      }
    }
  }

  // Build a lookup for services
  const serviceMap = new Map<string, K8sResource>();
  for (const svc of resources.services) {
    serviceMap.set(getResourceId(svc), svc);
  }

  // Process all route types
  const allRoutes = [
    ...resources.httpRoutes,
    ...resources.grpcRoutes,
    ...resources.tcpRoutes,
    ...resources.tlsRoutes,
    ...resources.udpRoutes,
  ];

  for (const route of allRoutes) {
    const routeId = addNode(route);
    const spec = route.spec as { parentRefs?: ParentReference[]; rules?: HTTPRouteRule[] } | undefined;

    // Link to parent Gateways
    const parentRefs = spec?.parentRefs || [];
    for (const parentRef of parentRefs) {
      const parentKind = parentRef.kind || 'Gateway';
      if (parentKind === 'Gateway') {
        const parentNs = parentRef.namespace || route.metadata.namespace;
        const parentId = getGatewayId(parentNs, parentRef.name);
        if (nodeIds.has(parentId)) {
          addEdge(parentId, routeId, parentRef.sectionName);
        }
      }
    }

    // Link to backend Services
    const rules = spec?.rules || [];
    for (const rule of rules) {
      const backendRefs = rule.backendRefs || [];
      for (const backendRef of backendRefs) {
        const backendKind = backendRef.kind || 'Service';
        if (backendKind === 'Service') {
          const backendNs = backendRef.namespace || route.metadata.namespace;
          const serviceId = getServiceId(backendNs, backendRef.name);

          // Add the service node if it exists in our service list
          const service = serviceMap.get(serviceId);
          if (service) {
            addNode(service);
            const portLabel = backendRef.port ? `:${backendRef.port}` : '';
            addEdge(routeId, serviceId, portLabel);
          }
        }
      }
    }
  }

  // Add ReferenceGrants
  for (const rg of resources.referenceGrants) {
    addNode(rg);
  }

  // Add SecurityPolicies and link to their targets
  for (const sp of resources.securityPolicies || []) {
    const spId = addNode(sp);
    const spec = sp.spec as { targetRefs?: ParentReference[] } | undefined;

    for (const targetRef of spec?.targetRefs || []) {
      const targetKind = targetRef.kind || 'Gateway';
      const targetNs = targetRef.namespace || sp.metadata.namespace || 'default';
      const targetName = targetRef.name;

      // Build target ID matching how resources are added via getResourceId
      const targetId = `${targetKind}/${targetNs}/${targetName}`;

      if (nodeIds.has(targetId)) {
        addEdge(targetId, spId);
      }
    }
  }

  // Apply layout and create namespace nodes
  return applyLayoutWithNamespaces(resourceNodes, edges, namespaceResources);
}

function applyLayoutWithNamespaces(
  resourceNodes: ResourceNode[],
  edges: Edge[],
  namespaceResources: Map<string, ResourceNode[]>
): { nodes: GraphNode[]; edges: Edge[] } {
  // Separate cluster-scoped nodes from namespaced nodes
  const clusterNodes = resourceNodes.filter((n) => !n.parentId);

  // First, calculate internal layouts for each namespace to get actual dimensions
  const namespaceLayouts = new Map<string, {
    innerLayout: { positions: Map<string, { x: number; y: number }>; width: number; height: number };
    groupWidth: number;
    groupHeight: number;
  }>();

  for (const [namespace, nodes] of namespaceResources) {
    const namespaceNodeIds = new Set(nodes.map((n) => n.id));
    const internalEdges = edges.filter(
      (e) => namespaceNodeIds.has(e.source) && namespaceNodeIds.has(e.target)
    );
    const innerLayout = layoutNodesInGroup(nodes, internalEdges);
    const groupWidth = innerLayout.width + NAMESPACE_PADDING_X * 2;
    const groupHeight = innerLayout.height + NAMESPACE_PADDING_Y * 2 + NAMESPACE_HEADER_HEIGHT;
    namespaceLayouts.set(namespace, { innerLayout, groupWidth, groupHeight });
  }

  // Create a dagre graph for top-level layout
  const g = new dagre.graphlib.Graph({ compound: true });
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 80 });

  // Add namespace group nodes with actual calculated dimensions
  for (const [namespace] of namespaceResources) {
    const nsNodeId = getNamespaceNodeId(namespace);
    const layout = namespaceLayouts.get(namespace)!;
    g.setNode(nsNodeId, { width: layout.groupWidth, height: layout.groupHeight });
  }

  // Add cluster-scoped nodes to dagre
  for (const node of clusterNodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  // Add edges between namespace groups and cluster nodes
  for (const edge of edges) {
    const sourceNode = resourceNodes.find((n) => n.id === edge.source);
    const targetNode = resourceNodes.find((n) => n.id === edge.target);

    const sourceId = sourceNode?.parentId || edge.source;
    const targetId = targetNode?.parentId || edge.target;

    // Only add edge if it's between different top-level nodes
    if (sourceId !== targetId) {
      g.setEdge(sourceId, targetId);
    }
  }

  // Run layout for top-level positioning
  dagre.layout(g);

  // Position namespace nodes and their children
  const namespaceNodes: NamespaceNode[] = [];

  for (const [namespace, nodes] of namespaceResources) {
    const nsNodeId = getNamespaceNodeId(namespace);
    const dagreNode = g.node(nsNodeId);
    if (!dagreNode) continue;

    const layout = namespaceLayouts.get(namespace)!;
    const { innerLayout, groupWidth, groupHeight } = layout;

    const nsX = dagreNode.x - groupWidth / 2;
    const nsY = dagreNode.y - groupHeight / 2;

    // Create the namespace node
    const nsData: NamespaceNodeData = {
      namespace,
      resourceCount: nodes.length,
      width: groupWidth,
      height: groupHeight,
    };
    namespaceNodes.push({
      id: nsNodeId,
      type: 'namespace',
      position: { x: nsX, y: nsY },
      data: nsData,
    });

    // Position child nodes relative to namespace node
    for (const node of nodes) {
      const innerPos = innerLayout.positions.get(node.id);
      if (innerPos) {
        node.position = {
          x: innerPos.x + NAMESPACE_PADDING_X,
          y: innerPos.y + NAMESPACE_PADDING_Y + NAMESPACE_HEADER_HEIGHT,
        };
      }
    }
  }

  // Position cluster-scoped nodes
  for (const node of clusterNodes) {
    const dagreNode = g.node(node.id);
    if (dagreNode) {
      node.position = {
        x: dagreNode.x - NODE_WIDTH / 2,
        y: dagreNode.y - NODE_HEIGHT / 2,
      };
    }
  }

  // Combine all nodes: namespace nodes first (they need to be rendered before their children)
  const allNodes: GraphNode[] = [...namespaceNodes, ...resourceNodes];

  return { nodes: allNodes, edges };
}

function layoutNodesInGroup(nodes: ResourceNode[], internalEdges: Edge[]): {
  positions: Map<string, { x: number; y: number }>;
  width: number;
  height: number;
} {
  const positions = new Map<string, { x: number; y: number }>();

  if (nodes.length === 0) {
    return { positions, width: NODE_WIDTH, height: NODE_HEIGHT };
  }

  // Use dagre for hierarchical layout within the namespace
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', nodesep: 30, ranksep: 40 });

  // Add nodes
  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  // Add edges for hierarchy
  for (const edge of internalEdges) {
    g.setEdge(edge.source, edge.target);
  }

  // Run layout
  dagre.layout(g);

  // Extract positions and calculate bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const node of nodes) {
    const dagreNode = g.node(node.id);
    if (dagreNode) {
      const x = dagreNode.x - NODE_WIDTH / 2;
      const y = dagreNode.y - NODE_HEIGHT / 2;
      positions.set(node.id, { x, y });
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + NODE_WIDTH);
      maxY = Math.max(maxY, y + NODE_HEIGHT);
    }
  }

  // Normalize positions to start at 0,0
  for (const [id, pos] of positions) {
    positions.set(id, { x: pos.x - minX, y: pos.y - minY });
  }

  const width = maxX - minX;
  const height = maxY - minY;

  return { positions, width, height };
}

import * as k8s from '@kubernetes/client-node';

const kc = new k8s.KubeConfig();
kc.loadFromDefault();

const customObjectsApi = kc.makeApiClient(k8s.CustomObjectsApi);
const coreV1Api = kc.makeApiClient(k8s.CoreV1Api);

// Gateway API resource types
const GATEWAY_API_GROUP = 'gateway.networking.k8s.io';
const GATEWAY_API_VERSION = 'v1';
const GATEWAY_API_VERSION_BETA = 'v1beta1';
const GATEWAY_API_VERSION_ALPHA = 'v1alpha2';

// Envoy Gateway resource types
const ENVOY_GATEWAY_GROUP = 'gateway.envoyproxy.io';
const ENVOY_GATEWAY_VERSION = 'v1alpha1';

interface K8sResource {
  kind: string;
  apiVersion: string;
  metadata: {
    name: string;
    namespace?: string;
    uid: string;
    labels?: Record<string, string>;
    annotations?: Record<string, string>;
    creationTimestamp?: string;
  };
  spec?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

interface GatewayApiResources {
  gatewayClasses: K8sResource[];
  gateways: K8sResource[];
  httpRoutes: K8sResource[];
  grpcRoutes: K8sResource[];
  tcpRoutes: K8sResource[];
  tlsRoutes: K8sResource[];
  udpRoutes: K8sResource[];
  referenceGrants: K8sResource[];
  services: K8sResource[];
  securityPolicies: K8sResource[];
}

// Fetches custom resources across all namespaces using cluster-wide list
async function listCustomResources(
  group: string,
  version: string,
  plural: string
): Promise<K8sResource[]> {
  try {
    const response = await customObjectsApi.listClusterCustomObject(
      group,
      version,
      plural
    );
    const body = response.body as { items?: K8sResource[] };
    return body.items || [];
  } catch (error: unknown) {
    const err = error as { response?: { statusCode?: number } };
    // Resource type might not exist in cluster
    if (err.response?.statusCode === 404) {
      return [];
    }
    console.error(`Error fetching ${plural}:`, error);
    return [];
  }
}

async function listServices(): Promise<K8sResource[]> {
  try {
    const response = await coreV1Api.listServiceForAllNamespaces();
    return (response.body.items || []).map((svc: k8s.V1Service) => ({
      kind: 'Service',
      apiVersion: 'v1',
      metadata: {
        name: svc.metadata?.name || '',
        namespace: svc.metadata?.namespace,
        uid: svc.metadata?.uid || '',
        labels: svc.metadata?.labels,
        annotations: svc.metadata?.annotations,
        creationTimestamp: svc.metadata?.creationTimestamp?.toISOString(),
      },
      spec: svc.spec as Record<string, unknown>,
      status: svc.status as Record<string, unknown>,
    }));
  } catch (error) {
    console.error('Error fetching services:', error);
    return [];
  }
}

export async function fetchAllGatewayApiResources(): Promise<GatewayApiResources> {
  // Fetch all resource types in parallel
  const [
    gatewayClasses,
    gateways,
    httpRoutes,
    grpcRoutes,
    tcpRoutes,
    tlsRoutes,
    udpRoutes,
    referenceGrantsBeta,
    referenceGrantsAlpha,
    services,
    securityPolicies,
  ] = await Promise.all([
    // GatewayClass (cluster-scoped)
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION, 'gatewayclasses'),
    // Gateway (namespaced)
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION, 'gateways'),
    // HTTPRoute (namespaced)
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION, 'httproutes'),
    // GRPCRoute (namespaced)
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION, 'grpcroutes'),
    // TCPRoute (namespaced) - v1alpha2
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION_ALPHA, 'tcproutes'),
    // TLSRoute (namespaced) - v1alpha2
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION_ALPHA, 'tlsroutes'),
    // UDPRoute (namespaced) - v1alpha2
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION_ALPHA, 'udproutes'),
    // ReferenceGrant (namespaced) - v1beta1
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION_BETA, 'referencegrants'),
    // ReferenceGrant (namespaced) - v1alpha2 for older clusters
    listCustomResources(GATEWAY_API_GROUP, GATEWAY_API_VERSION_ALPHA, 'referencegrants'),
    // Services (for backend references)
    listServices(),
    // SecurityPolicy (namespaced) - Envoy Gateway
    listCustomResources(ENVOY_GATEWAY_GROUP, ENVOY_GATEWAY_VERSION, 'securitypolicies'),
  ]);

  // Merge referenceGrants from different API versions (dedupe by uid)
  const allReferenceGrants = [...referenceGrantsBeta];
  const existingUids = new Set(referenceGrantsBeta.map((r) => r.metadata.uid));
  for (const grant of referenceGrantsAlpha) {
    if (!existingUids.has(grant.metadata.uid)) {
      allReferenceGrants.push(grant);
    }
  }

  return {
    gatewayClasses,
    gateways,
    httpRoutes,
    grpcRoutes,
    tcpRoutes,
    tlsRoutes,
    udpRoutes,
    referenceGrants: allReferenceGrants,
    services,
    securityPolicies,
  };
}

export function getCurrentContext(): string {
  return kc.getCurrentContext();
}

export function getCurrentCluster(): string | undefined {
  const context = kc.getContextObject(kc.getCurrentContext());
  return context?.cluster;
}

export interface K8sMetadata {
  name: string;
  namespace?: string;
  uid: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  creationTimestamp?: string;
}

export interface K8sResource {
  kind: string;
  apiVersion: string;
  metadata: K8sMetadata;
  spec?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

export interface GatewayApiResources {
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

export interface ContextInfo {
  context: string;
  cluster?: string;
}

// Gateway API specific types
export interface ParentReference {
  group?: string;
  kind?: string;
  namespace?: string;
  name: string;
  sectionName?: string;
  port?: number;
}

export interface BackendRef {
  group?: string;
  kind?: string;
  namespace?: string;
  name: string;
  port?: number;
  weight?: number;
}

export interface HTTPRouteRule {
  matches?: unknown[];
  filters?: unknown[];
  backendRefs?: BackendRef[];
}

export interface GatewayListener {
  name: string;
  hostname?: string;
  port: number;
  protocol: string;
  tls?: {
    mode?: string;
    certificateRefs?: Array<{
      group?: string;
      kind?: string;
      namespace?: string;
      name: string;
    }>;
  };
  allowedRoutes?: {
    namespaces?: {
      from?: string;
      selector?: unknown;
    };
    kinds?: Array<{
      group?: string;
      kind: string;
    }>;
  };
}

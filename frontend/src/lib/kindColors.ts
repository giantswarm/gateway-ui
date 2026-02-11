// Centralized color configuration for Kubernetes resource kinds
// Used across ResourceNode, DetailsPanel, and MiniMap

export interface KindColorScheme {
  bg: string;       // Tailwind background class (light, for nodes)
  border: string;   // Tailwind border class
  text: string;     // Tailwind text class
  hex: string;      // Hex color for MiniMap
  headerBg: string; // Tailwind background class (solid, for headers)
}

export const kindColors: Record<string, KindColorScheme> = {
  GatewayClass: {
    bg: 'bg-purple-100',
    border: 'border-purple-500',
    text: 'text-purple-700',
    hex: '#a855f7',
    headerBg: 'bg-purple-500',
  },
  Gateway: {
    bg: 'bg-blue-100',
    border: 'border-blue-500',
    text: 'text-blue-700',
    hex: '#3b82f6',
    headerBg: 'bg-blue-500',
  },
  HTTPRoute: {
    bg: 'bg-green-100',
    border: 'border-green-500',
    text: 'text-green-700',
    hex: '#22c55e',
    headerBg: 'bg-green-500',
  },
  GRPCRoute: {
    bg: 'bg-teal-100',
    border: 'border-teal-500',
    text: 'text-teal-700',
    hex: '#14b8a6',
    headerBg: 'bg-teal-500',
  },
  TCPRoute: {
    bg: 'bg-orange-100',
    border: 'border-orange-500',
    text: 'text-orange-700',
    hex: '#f97316',
    headerBg: 'bg-orange-500',
  },
  TLSRoute: {
    bg: 'bg-yellow-100',
    border: 'border-yellow-600',
    text: 'text-yellow-700',
    hex: '#eab308',
    headerBg: 'bg-yellow-500',
  },
  UDPRoute: {
    bg: 'bg-pink-100',
    border: 'border-pink-500',
    text: 'text-pink-700',
    hex: '#ec4899',
    headerBg: 'bg-pink-500',
  },
  ReferenceGrant: {
    bg: 'bg-gray-100',
    border: 'border-gray-500',
    text: 'text-gray-700',
    hex: '#6b7280',
    headerBg: 'bg-gray-500',
  },
  Service: {
    bg: 'bg-indigo-100',
    border: 'border-indigo-500',
    text: 'text-indigo-700',
    hex: '#6366f1',
    headerBg: 'bg-indigo-500',
  },
  SecurityPolicy: {
    bg: 'bg-red-100',
    border: 'border-red-500',
    text: 'text-red-700',
    hex: '#ef4444',
    headerBg: 'bg-red-500',
  },
};

export const defaultKindColor: KindColorScheme = {
  bg: 'bg-slate-100',
  border: 'border-slate-500',
  text: 'text-slate-700',
  hex: '#94a3b8',
  headerBg: 'bg-slate-500',
};

export function getKindColor(kind: string): KindColorScheme {
  return kindColors[kind] || defaultKindColor;
}

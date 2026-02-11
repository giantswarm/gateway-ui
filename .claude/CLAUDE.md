# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gateway UI is a Kubernetes Gateway API visualizer. It renders an interactive graph of Gateway API resources (GatewayClass, Gateway, HTTPRoute, etc.) and their relationships using React Flow. The project has a two-directory structure (not an npm workspace):

- **`backend/`** — Express.js server that reads Gateway API resources from a Kubernetes cluster via `@kubernetes/client-node`
- **`frontend/`** — React 19 + Vite + TypeScript app that renders an interactive directed graph

## Development Commands

Each directory has its own `package.json` and must be managed independently.

### Backend (Express + TypeScript)
```bash
cd backend && npm install
npm run dev       # tsx watch with hot reload (port 3001)
npm run build     # tsc compile to dist/
npm start         # run compiled dist/index.js
```

### Frontend (React + Vite)
```bash
cd frontend && npm install
npm run dev       # Vite dev server (port 5173, proxies /api to :3001)
npm run build     # tsc type-check + vite build
npm run lint      # ESLint (flat config, eslint v9)
npm run preview   # preview production build
```

Both servers must be running for development. The Vite dev server proxies `/api/*` requests to the backend at `localhost:3001`.

### No test infrastructure exists yet.

## Architecture

### Data Flow
1. Backend loads kubeconfig from default locations and fetches all Gateway API resources in parallel via `CustomObjectsApi` and `CoreV1Api`
2. Frontend's `useGatewayResources` hook fetches `/api/resources` and `/api/context`
3. `buildGraphFromResources()` in `graphLayout.ts` converts K8s resources into React Flow nodes and edges
4. Dagre performs a two-level hierarchical layout: first within each namespace, then across the top-level graph
5. React Flow renders the interactive graph with custom `ResourceNode` and `NamespaceNode` components

### Backend API Endpoints
- `GET /api/health` — health check
- `GET /api/context` — current kubectl context and cluster name
- `GET /api/resources` — all Gateway API resources across all namespaces

### Key Frontend Modules
- `components/GatewayGraph.tsx` — main graph component using React Flow, manages node/edge state and selection
- `components/DetailsPanel.tsx` — resizable side panel showing resource metadata and YAML
- `components/nodes/ResourceNode.tsx` and `NamespaceNode.tsx` — custom React Flow node types
- `lib/graphLayout.ts` — Dagre-based layout algorithm with namespace grouping
- `lib/kindColors.ts` — HSL color scheme per resource kind
- `hooks/useGatewayResources.ts` — data fetching hook
- `types.ts` — TypeScript interfaces for K8s resources

### Known Patterns
- Path alias: `@/*` maps to `frontend/src/*`
- Styling: Tailwind CSS with HSL CSS custom properties for theming (dark mode vars defined but no toggle)
- State: React hooks + local component state only (no Redux/Zustand)
- K8s resource types are duplicated between frontend (`types.ts`) and backend (`kubernetes.ts`)
- Backend gracefully handles missing CRDs (returns empty arrays on 404)
- ReferenceGrants are fetched from both `v1beta1` and `v1alpha2` and deduped by UID

### Kubernetes Resources Fetched
Cluster-scoped: GatewayClass. Namespaced: Gateway, HTTPRoute, GRPCRoute, TCPRoute, TLSRoute, UDPRoute, ReferenceGrant, Service, SecurityPolicy (Envoy Gateway extension).

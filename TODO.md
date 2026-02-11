# Gateway API Visualizer - TODO

## Feature Enhancements

### Details display

#### Gateway details
- [ ] Show each listener as a separate graph node connected to the Gateway

#### HTTPRoute Details
- [ ] Show the rules in `.spec.rules` in a more friendly way
- [ ] Highlight negative conditions. Example:
    ```yaml
    - lastTransitionTime: 2026-02-10T13:21:44Z
      message: "Failed to process route rule 2 backendRef 0: service tempo/tempo-gateway not found."
      observedGeneration: 1
      reason: BackendNotFound
      status: "False"
      type: ResolvedRefs
      ```

### Auto-refresh
- [ ] Add periodic polling to refresh resources automatically
- [ ] Consider WebSocket or server-sent events for real-time updates
- [ ] Add visual indicator when data is stale or refreshing

### Search and Filter
- [ ] Filter graph by namespace
- [ ] Filter by resource type (show/hide GatewayClass, Gateway, Routes, Services)
- [ ] Search by resource name
- [ ] Highlight matching nodes in the graph

### Improved Edge Labels
- [ ] Show routing rules on HTTPRoute edges (path, headers, etc.)
- [ ] Display port numbers more prominently
- [ ] Add tooltips with full routing details on hover

### Legend
- [ ] Add a collapsible legend showing color coding for each resource type
- [ ] Include resource count per type in the legend

### Dark Mode
- [ ] Add dark mode toggle (CSS variables are already configured)
- [ ] Persist theme preference in localStorage

### Namespace Grouping
- [x] Group graph nodes visually by namespace
- [x] Use React Flow's grouping/subflow feature to create namespace containers
- [ ] Allow collapsing/expanding namespace groups
- [x] Show namespace name as group header

### Graph Improvements
- [ ] Add zoom-to-fit button
- [ ] Add ability to collapse/expand sections of the graph
- [ ] Support multiple layout algorithms (hierarchical, force-directed)

### Empty State Handling
- [ ] Detect when Gateway API CRDs are not installed in the cluster
- [ ] Show helpful message when no Gateway API resources exist
- [ ] Provide guidance on how to install Gateway API CRDs
- [ ] Distinguish between "CRDs not installed" vs "no resources created yet"

## Code Quality Improvements

### Error Handling
- [ ] Add React Error Boundary to catch and display component errors gracefully
- [ ] Pass error details from backend to frontend for better debugging
  - File: `backend/src/index.ts`
  - Currently returns generic error message, should include `error.message`

### Fetch Improvements
- [ ] Add AbortController to cancel in-flight requests on unmount or refetch
  - File: `frontend/src/hooks/useGatewayResources.ts`
  - Prevents memory leaks and race conditions

### Type Safety
- [ ] Add runtime validation for Kubernetes resource specs before type assertions
  - File: `frontend/src/lib/graphLayout.ts`
  - Currently uses `as` casts without validation

### Code Organization
- [ ] Extract shared types into a common package to avoid duplication
  - `K8sResource` and `GatewayApiResources` are duplicated between frontend and backend
  - Consider using a `shared/` directory with TypeScript path mapping

## Testing

- [ ] Add unit tests for graph layout logic
- [ ] Add unit tests for Kubernetes resource fetching
- [ ] Add component tests for React components
- [ ] Add E2E tests with mock Kubernetes API responses

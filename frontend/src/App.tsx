import { RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { GatewayGraph } from './components/GatewayGraph';
import { useGatewayResources } from './hooks/useGatewayResources';

function App() {
  const { resources, context, loading, error, refetch } = useGatewayResources();

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border px-4 py-3 flex items-center justify-between bg-card">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-foreground">
            Gateway API Visualizer
          </h1>
          {context && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="px-2 py-0.5 bg-muted rounded text-xs font-medium">
                {context.context}
              </span>
              {context.cluster && (
                <span className="text-xs">({context.cluster})</span>
              )}
            </div>
          )}
        </div>
        <button
          onClick={refetch}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Refresh
        </button>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {loading && !resources && (
          <div className="h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p>Loading Gateway API resources...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-red-500 max-w-md text-center">
              <AlertCircle className="w-8 h-8" />
              <p className="font-medium">Failed to load resources</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <button
                onClick={refetch}
                className="mt-2 px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {resources && !error && <GatewayGraph resources={resources} />}
      </main>

      {/* Footer with stats */}
      {resources && (
        <footer className="border-t border-border px-4 py-2 bg-card">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Stat label="GatewayClasses" count={resources.gatewayClasses.length} />
            <Stat label="Gateways" count={resources.gateways.length} />
            <Stat label="HTTPRoutes" count={resources.httpRoutes.length} />
            <Stat label="GRPCRoutes" count={resources.grpcRoutes.length} />
            <Stat label="TCPRoutes" count={resources.tcpRoutes.length} />
            <Stat label="TLSRoutes" count={resources.tlsRoutes.length} />
            <Stat label="Services" count={resources.services.length} />
          </div>
        </footer>
      )}
    </div>
  );
}

function Stat({ label, count }: { label: string; count: number }) {
  if (count === 0) return null;
  return (
    <span>
      <span className="font-medium text-foreground">{count}</span> {label}
    </span>
  );
}

export default App;

import { useState, useEffect, useCallback } from 'react';
import type { GatewayApiResources, ContextInfo } from '../types';

interface UseGatewayResourcesResult {
  resources: GatewayApiResources | null;
  context: ContextInfo | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useGatewayResources(): UseGatewayResourcesResult {
  const [resources, setResources] = useState<GatewayApiResources | null>(null);
  const [context, setContext] = useState<ContextInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [resourcesRes, contextRes] = await Promise.all([
        fetch('/api/resources'),
        fetch('/api/context'),
      ]);

      if (!resourcesRes.ok) {
        throw new Error(`Failed to fetch resources: ${resourcesRes.statusText}`);
      }
      if (!contextRes.ok) {
        throw new Error(`Failed to fetch context: ${contextRes.statusText}`);
      }

      const resourcesData = await resourcesRes.json();
      const contextData = await contextRes.json();

      setResources(resourcesData);
      setContext(contextData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { resources, context, loading, error, refetch: fetchData };
}

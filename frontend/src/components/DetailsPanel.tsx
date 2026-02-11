import { useState, useCallback, useEffect } from 'react';
import { X, GripVertical } from 'lucide-react';
import { stringify as yamlStringify } from 'yaml';
import { cn } from '@/lib/utils';
import { getKindColor } from '@/lib/kindColors';
import type { K8sResource } from '@/types';

interface DetailsPanelProps {
  resource: K8sResource;
  onClose: () => void;
}

const MIN_WIDTH = 280;
const MAX_WIDTH = 800;
const DEFAULT_WIDTH = 384; // w-96 = 24rem = 384px

export function DetailsPanel({ resource, onClose }: DetailsPanelProps) {
  const { metadata, spec, status, kind, apiVersion } = resource;
  const colors = getKindColor(kind);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      setWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  return (
    <div
      className="border-l border-border bg-card flex flex-col h-full relative"
      style={{ width }}
    >
      {/* Resize handle */}
      <div
        onMouseDown={handleMouseDown}
        className={cn(
          'absolute left-0 top-0 bottom-0 w-1 cursor-col-resize group flex items-center justify-center',
          'hover:bg-primary/20 transition-colors',
          isResizing && 'bg-primary/30'
        )}
      >
        <div className={cn(
          'absolute left-0 w-4 h-12 flex items-center justify-center',
          'opacity-0 group-hover:opacity-100 transition-opacity',
          isResizing && 'opacity-100'
        )}>
          <GripVertical className="w-3 h-3 text-muted-foreground" />
        </div>
      </div>

      {/* Header */}
      <div className={cn('px-4 py-3 flex items-center justify-between', colors.headerBg)}>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white/80 uppercase tracking-wider">
            {kind}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-white/20 transition-colors"
        >
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Basic Info */}
        <Section title="Metadata">
          <FieldGroup>
            <Field label="Name" value={metadata.name} />
            {metadata.namespace && (
              <Field label="Namespace" value={metadata.namespace} />
            )}
            <Field label="API Version" value={apiVersion} />
            {metadata.creationTimestamp && (
              <Field
                label="Created"
                value={new Date(metadata.creationTimestamp).toLocaleString()}
              />
            )}
          </FieldGroup>
        </Section>

        {/* Labels */}
        {metadata.labels && Object.keys(metadata.labels).length > 0 && (
          <Section title="Labels">
            <FieldGroup>
              {Object.entries(metadata.labels).map(([key, value]) => (
                <Field key={key} label={key} value={value} />
              ))}
            </FieldGroup>
          </Section>
        )}

        {/* Annotations */}
        {metadata.annotations && Object.keys(metadata.annotations).length > 0 && (
          <Section title="Annotations">
            <FieldGroup>
              {Object.entries(metadata.annotations).map(([key, value]) => (
                <Field key={key} label={key} value={value} />
              ))}
            </FieldGroup>
          </Section>
        )}

        {/* Hostnames (HTTPRoute) */}
        {(() => {
          if (kind !== 'HTTPRoute' || !spec?.hostnames || !Array.isArray(spec.hostnames)) return null;
          const hostnames = spec.hostnames as string[];
          if (hostnames.length === 0) return null;
          return (
            <Section title="Hostnames">
              <ul className="text-sm space-y-1">
                {hostnames.map((hostname, index) => (
                  <li key={index} className="text-foreground font-medium">
                    {hostname}
                  </li>
                ))}
              </ul>
            </Section>
          );
        })()}

        {/* Spec */}
        {spec && Object.keys(spec).length > 0 && (
          <Section title="Spec">
            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
              {yamlStringify(spec)}
            </pre>
          </Section>
        )}

        {/* Status */}
        {status && Object.keys(status).length > 0 && (
          <Section title="Status">
            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
              {yamlStringify(status)}
            </pre>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground mb-2">{title}</h3>
      {children}
    </div>
  );
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground font-medium break-words">{value}</span>
    </>
  );
}

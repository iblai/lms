'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePersonnalizedCatalog } from '@/hooks/search/use-personnalized-catalog';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { getUserName } from '@/utils/helpers';
import { Chip } from './certificate-ui';

export type CatalogPick = { id: string; name: string };
export type CatalogPickKind = 'courses' | 'programs';

const LABELS: Record<CatalogPickKind, { title: string; placeholder: string; empty: string }> = {
  courses: {
    title: 'Courses',
    placeholder: 'Search courses by name',
    empty: 'No courses match.',
  },
  programs: {
    title: 'Programs',
    placeholder: 'Search programs by name',
    empty: 'No programs match.',
  },
};

/** One catalog search hit, reduced to what a credential attachment needs. */
export const toCatalogPick = (
  kind: CatalogPickKind,
  hit: { data?: Record<string, unknown> } | undefined,
): CatalogPick | null => {
  const data = hit?.data;
  if (!data) return null;
  const id = String((kind === 'courses' ? data.course_id : data.program_id) ?? '');
  if (!id) return null;
  return { id, name: String(data.name || id) };
};

/**
 * Search-and-pick for the courses or programs a credential is attached to.
 * The tenant's catalog is searched through the same personalised search the
 * Discover page uses, limited to the one content type.
 */
export function CatalogItemPicker({
  kind,
  selected,
  onChange,
  disabled,
}: {
  kind: CatalogPickKind;
  selected: CatalogPick[];
  onChange: (next: CatalogPick[]) => void;
  disabled?: boolean;
}) {
  const tenant = useTenantParam();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<CatalogPick[]>([]);
  const [searching, setSearching] = useState(false);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const { handleSearch } = usePersonnalizedCatalog();
  // `handleSearch` is recreated every render; the effect only cares about the query.
  const searchRef = useRef(handleSearch);
  searchRef.current = handleSearch;

  useEffect(() => {
    if (!focused && !debouncedQuery) return;
    let cancelled = false;
    setSearching(true);
    searchRef
      .current({
        username: getUserName() ?? '',
        tenant,
        content: [kind],
        query: debouncedQuery || undefined,
        limit: 8,
      })
      .then((response) => {
        if (cancelled) return;
        const hits = (response?.data?.results ?? []) as Array<{ data?: Record<string, unknown> }>;
        setResults(
          hits.map((hit) => toCatalogPick(kind, hit)).filter((pick): pick is CatalogPick => !!pick),
        );
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, focused, kind, tenant]);

  const selectedIds = new Set(selected.map((pick) => pick.id));
  const candidates = results.filter((pick) => !selectedIds.has(pick.id));
  const inputId = `${kind}-picker`;
  const labels = LABELS[kind];

  return (
    <div className="space-y-2" data-testid={`${kind}-picker`}>
      <Label htmlFor={inputId}>{labels.title}</Label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid={`${kind}-picker-selected`}>
          {selected.map((pick) => (
            <Chip
              key={pick.id}
              label={pick.name}
              onRemove={
                disabled ? undefined : () => onChange(selected.filter((s) => s.id !== pick.id))
              }
            />
          ))}
        </div>
      )}
      {!disabled && (
        <>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden
            />
            <Input
              id={inputId}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setFocused(true)}
              placeholder={labels.placeholder}
              className="h-9 pl-9"
              autoComplete="off"
            />
          </div>
          {focused && (
            <ul
              className="max-h-48 divide-y divide-gray-100 overflow-y-auto rounded-md border border-gray-200"
              aria-label={`${labels.title} results`}
            >
              {searching && candidates.length === 0 && (
                <li className="px-3 py-2 text-xs text-gray-500">Searching…</li>
              )}
              {!searching && candidates.length === 0 && (
                <li className="px-3 py-2 text-xs text-gray-500">{labels.empty}</li>
              )}
              {candidates.map((pick) => (
                <li key={pick.id}>
                  <button
                    type="button"
                    onClick={() => onChange([...selected, pick])}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm text-gray-800 hover:bg-amber-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{pick.name}</span>
                      <span className="block truncate text-xs text-gray-500">{pick.id}</span>
                    </span>
                    <Plus className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

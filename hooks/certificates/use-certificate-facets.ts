import { useCallback, useMemo, useState } from 'react';
import type { CredentialDefinition } from '@/types/credentials';
import type { CourseFacet } from '@/types/courses';
import { credentialSignalLabel, credentialTypeLabel } from '@/utils/certificates';

type FacetDefinition = {
  slug: string;
  label: string;
  values: (credential: CredentialDefinition) => string[];
};

export const CERTIFICATE_FACETS: FacetDefinition[] = [
  { slug: 'type', label: 'Type', values: (c) => [credentialTypeLabel(c.credentialType)] },
  { slug: 'course', label: 'Course', values: (c) => (c.courses ?? []).map((x) => x.name) },
  { slug: 'program', label: 'Program', values: (c) => (c.programs ?? []).map((x) => x.name) },
  { slug: 'pathway', label: 'Pathway', values: (c) => (c.pathways ?? []).map((x) => x.name) },
  { slug: 'awarded', label: 'Awarded', values: (c) => [credentialSignalLabel(c.signal)] },
];

export type SelectedFacets = Record<string, string[]>;

const matchesSearch = (credential: CredentialDefinition, search: string) => {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [credential.name, credential.description].some((text) =>
    text?.toLowerCase().includes(needle),
  );
};

/** Within a facet any selected term matches; across facets every facet must. */
export const matchesFacets = (credential: CredentialDefinition, selected: SelectedFacets) =>
  CERTIFICATE_FACETS.every(({ slug, values }) => {
    const terms = selected[slug];
    if (!terms?.length) return true;
    const own = values(credential);
    return terms.some((term) => own.includes(term));
  });

/** Facets with per-term counts over every certificate; facets with no terms are left out. */
export const buildFacets = (credentials: CredentialDefinition[]): CourseFacet[] =>
  CERTIFICATE_FACETS.map(({ slug, label, values }) => {
    const counts = new Map<string, number>();
    credentials.forEach((credential) => {
      new Set(values(credential).filter(Boolean)).forEach((value) =>
        counts.set(value, (counts.get(value) ?? 0) + 1),
      );
    });
    const terms = [...counts.entries()]
      .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
      .map(([key, count]) => ({ key, count }));
    return { slug, label, terms };
  }).filter((facet) => facet.terms.length > 0);

/** Discover-style facet state (expand, per-facet term search, selection) over the certificates. */
export function useCertificateFacets(credentials: CredentialDefinition[], search: string) {
  const [selected, setSelected] = useState<SelectedFacets>({});
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [termQueries, setTermQueries] = useState<Record<string, string>>({});

  const baseFacets = useMemo(() => buildFacets(credentials), [credentials]);

  const facets = useMemo(
    () => baseFacets.map((facet) => ({ ...facet, expanded: !collapsed[facet.slug] })),
    [baseFacets, collapsed],
  );

  const filteredFacets = useMemo(
    () =>
      facets.map((facet) => {
        const query = termQueries[facet.slug]?.trim().toLowerCase();
        return query
          ? {
              ...facet,
              terms: facet.terms.filter((term) => term.key.toLowerCase().includes(query)),
            }
          : facet;
      }),
    [facets, termQueries],
  );

  const filtered = useMemo(
    () =>
      credentials.filter(
        (credential) => matchesSearch(credential, search) && matchesFacets(credential, selected),
      ),
    [credentials, search, selected],
  );

  const handleSelectFacets = useCallback((slug: string, term: string) => {
    setSelected((current) => {
      const terms = current[slug] ?? [];
      const next = terms.includes(term) ? terms.filter((t) => t !== term) : [...terms, term];
      const { [slug]: _removed, ...rest } = current;
      return next.length ? { ...rest, [slug]: next } : rest;
    });
  }, []);

  const isFacetTermSelected = useCallback(
    (slug: string, term: string) => !!selected[slug]?.includes(term),
    [selected],
  );

  const handleToggleFacet = useCallback(
    (slug: string) => setCollapsed((current) => ({ ...current, [slug]: !current[slug] })),
    [],
  );

  const handleFilterFacets = useCallback(
    (slug: string, value: string) => setTermQueries((current) => ({ ...current, [slug]: value })),
    [],
  );

  const clearSelection = useCallback(() => setSelected({}), []);

  return {
    facets,
    filteredFacets,
    filtered,
    selected,
    handleSelectFacets,
    isFacetTermSelected,
    handleToggleFacet,
    handleFilterFacets,
    clearSelection,
  };
}

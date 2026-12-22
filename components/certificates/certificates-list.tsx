'use client';

import { useEffect, useState } from 'react';
import { Filter, Plus, Search, X } from 'lucide-react';
import { useTenantLogo } from '@iblai/iblai-js/web-containers';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import { DiscoverFacetsFilter } from '@/components/discover-facets-filter';
import { DiscoverFilterDrawer } from '@/components/discover-filter-drawer';
import { FacetFilterContext } from '@/contexts/facet-filter-context';
import {
  CERTIFICATE_FACETS,
  useCertificateFacets,
} from '@/hooks/certificates/use-certificate-facets';
import { config } from '@/lib/config';
import { useListAllCredentialsQuery } from '@/services/credentials';
import type { CredentialDefinition } from '@/types/credentials';
import { getUserName } from '@/utils/helpers';
import { CertificateCard } from './certificate-card';
import { ActionButton, Notice, errorMessage } from './certificate-ui';
import { CredentialFormDialog } from './credential-form-dialog';
import { AppLoader } from '@/components/app-loader';

// Divides evenly into the grid's 2, 3 and 4 columns.
export const PAGE_SIZE = 12;

const EMPTY: CredentialDefinition[] = [];

const facetLabel = (slug: string) =>
  CERTIFICATE_FACETS.find((facet) => facet.slug === slug)?.label ?? slug;

/** The tenant's certificates: filter, search, create, edit, delete, and a way into each one. */
export function CertificatesList({ tenant }: { tenant: string }) {
  const username = getUserName() ?? '';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const logo = useTenantLogo(tenant, config.urls.dm());

  const { data, isLoading, isError, error, refetch } = useListAllCredentialsQuery({
    org: tenant,
    username,
  });
  const credentials = data ?? EMPTY;
  const {
    facets,
    filteredFacets,
    filtered,
    selected,
    handleSelectFacets,
    isFacetTermSelected,
    handleToggleFacet,
    handleFilterFacets,
    clearSelection,
  } = useCertificateFacets(credentials, search);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selectedEntries = Object.entries(selected);
  const isFiltering = selectedEntries.length > 0 || search.trim() !== '';

  useEffect(() => {
    setPage(1);
  }, [search, selected]);

  return (
    <FacetFilterContext.Provider
      value={{
        facetsLoading: isLoading,
        isError,
        facets,
        filteredFacets,
        handleToggleFacet,
        handleFilterFacets,
        isFacetTermSelected,
        handleSelectFacets,
        filterDrawerOpen,
        setFilterDrawerOpen,
      }}
    >
      <div className="flex h-full min-h-0" data-testid="certificates-list">
        <aside
          className="hidden w-64 shrink-0 overflow-y-auto border-r border-gray-200 p-6 md:block"
          aria-label="Certificate filters"
          data-testid="certificate-filters"
        >
          <DiscoverFacetsFilter />
        </aside>

        <div
          className="min-w-0 flex-1 space-y-4 overflow-y-auto px-4 py-6 sm:px-6"
          data-testid="certificates-results"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full max-w-xs items-center gap-2 md:max-w-xs">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search certificates"
                  aria-label="Search certificates"
                  className="h-9 pl-9"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 md:hidden"
                onClick={() => setFilterDrawerOpen(true)}
              >
                <Filter className="h-4 w-4" aria-hidden />
                Filter
              </Button>
            </div>
            <ActionButton
              variant="primary"
              type="button"
              onClick={() => setCreating(true)}
              data-testid="create-certificate"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Create Certificate
            </ActionButton>
          </div>

          {selectedEntries.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-2"
              data-testid="certificate-filter-chips"
            >
              {selectedEntries.map(([slug, terms]) => (
                <div
                  key={slug}
                  className="flex items-center rounded-md bg-gray-100 px-3 py-1 text-sm"
                >
                  <span className="mr-1 text-gray-600">{facetLabel(slug)}:</span>
                  {terms.map((term) => (
                    <span key={term} className="ml-1 inline-flex items-center text-gray-600">
                      {term}
                      <button
                        type="button"
                        onClick={() => handleSelectFacets(slug, term)}
                        className="ml-1 text-gray-400 hover:text-gray-600"
                        aria-label={`Remove filter ${facetLabel(slug)}: ${term}`}
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </span>
                  ))}
                </div>
              ))}
              <button
                type="button"
                onClick={clearSelection}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 hover:underline"
              >
                Clear Filters
              </button>
            </div>
          )}

          {isError && (
            <Notice tone="error">
              {errorMessage(error, 'The certificates could not be loaded.')}{' '}
              <button type="button" onClick={() => refetch()} className="font-medium underline">
                Try again
              </button>
            </Notice>
          )}

          {isLoading && (
            <div
              className="flex justify-center p-8"
              role="status"
              aria-label="Loading certificates"
            >
              <div aria-hidden="true">
                <AppLoader className="h-auto" />
              </div>
            </div>
          )}

          {!isLoading && !isError && rows.length === 0 && (
            <DefaultEmptyBox
              message={
                credentials.length > 0 && isFiltering
                  ? 'No certificates match your search or filters.'
                  : 'No certificates yet. Create one to start issuing.'
              }
            />
          )}

          {rows.length > 0 && (
            <div
              className="grid w-full grid-cols-1 gap-4 min-[450px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
              data-testid="certificates-grid"
            >
              {rows.map((credential) => (
                <CertificateCard
                  key={credential.entityId}
                  tenant={tenant}
                  credential={credential}
                  logo={logo}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && rows.length > 0 && (
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                Page {currentPage} of {totalPages} · {filtered.length} certificates
              </span>
              <span className="flex gap-2">
                <ActionButton
                  type="button"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </ActionButton>
                <ActionButton
                  type="button"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </ActionButton>
              </span>
            </div>
          )}
        </div>

        {filterDrawerOpen && <DiscoverFilterDrawer title="Filter certificates" />}
      </div>

      <CredentialFormDialog open={creating} onOpenChange={setCreating} />
    </FacetFilterContext.Provider>
  );
}

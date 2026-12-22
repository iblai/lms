'use client';

import { useState, useEffect } from 'react';
import { Filter, X } from 'lucide-react';
import { CourseCardSkeleton } from '@/components/course-card-skeleton';
import { useDiscover, ENROLLMENT_FACET_SLUG } from '@/hooks/discover/use-discover';
import { SkeletonMultiplier } from '@/components/skeleton-multiplier';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import isEmpty from 'lodash/isEmpty';
import React from 'react';
import { DiscoverContentCard } from '@/components/discover-content-card';
import AccessiblePaginate from '@/components/ui/accessible-paginate';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { NoCoursesEmptyBox } from '@/components/no-courses-empty-box';
import { DiscoverFacetsFilter } from '@/components/discover-facets-filter';
import { DiscoverFilterDrawer } from '@/components/discover-filter-drawer';
import { FacetFilterContext } from '@/contexts/facet-filter-context';
import { TOUR_TARGET } from '@/components/product-tour/tour-targets';

/**
 * Deep-link params → facet seed: `q` (navbar search), `content`
 * (courses|programs|pathways), and `enrolled=true` / `recommended=true`
 * (both terms of the one synthetic Access facet).
 */
const facetsFromSearchParams = (searchParams: URLSearchParams) => {
  const contentParam = searchParams.get('content');
  const enrolledParam = searchParams.get('enrolled');
  const recommendedParam = searchParams.get('recommended');
  return {
    q: searchParams.get('q') ? [decodeURIComponent(searchParams.get('q') || '')] : [],
    ...(contentParam !== null && {
      content: contentParam ? contentParam.split(',').filter(Boolean) : [],
    }),
    ...((enrolledParam !== null || recommendedParam !== null) && {
      enrollment: [
        ...(enrolledParam === 'true' ? ['Enrolled'] : []),
        ...(recommendedParam === 'true' ? ['Recommended'] : []),
      ],
    }),
  };
};

export default function DiscoverPage() {
  const [limit] = useState<number>(12);
  const searchParams = useSearchParams();
  // Seed once at mount so the very first catalog request already carries
  // the deep-linked filters; the effect below keeps later URL changes in
  // sync.
  const [initialFacets] = useState(() => facetsFromSearchParams(searchParams));
  const {
    facets,
    contentsLoading,
    facetsLoading,
    isError,
    catalogEmpty,
    handleToggleFacet,
    selectedFacets,
    isFacetTermSelected,
    handleSelectFacets,
    pagination,
    setPage,
    handleFilterFacets,
    filteredFacets,
    setSelectedFacets,
    displayCards,
    enrolledOnly,
    enrollmentsLoading,
    recommendedOnly,
    recommendationsLoading,
  } = useDiscover({
    limit,
    initialFacets,
  });
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // Keep the filters in sync with URL changes after mount (the navbar
  // search pushes a new `q`, the sidebar's Courses / Programs / Pathways
  // entries deep-link the user's enrollments).
  useEffect(() => {
    setSelectedFacets((previous) => ({
      ...previous,
      ...facetsFromSearchParams(searchParams),
    }));
  }, [searchParams, setSelectedFacets]);

  /** Either user-scoped filter is on — cards come from user endpoints. */
  const userContentOnly = enrolledOnly || recommendedOnly;
  /** Any facet term (incl. navbar search `q`) narrows the catalog. */
  const hasActiveFilters = Object.values(selectedFacets ?? {}).some(
    (terms) => (terms?.length ?? 0) > 0,
  );
  const cardsBusy =
    contentsLoading ||
    (enrolledOnly && enrollmentsLoading) ||
    (recommendedOnly && recommendationsLoading);

  return (
    <>
      <FacetFilterContext.Provider
        value={{
          facetsLoading,
          isError,
          filteredFacets,
          facets,
          handleToggleFacet,
          handleFilterFacets,
          isFacetTermSelected,
          handleSelectFacets,
          filterDrawerOpen,
          setFilterDrawerOpen,
        }}
      >
        <main
          className="flex flex-1 overflow-hidden"
          data-tour-page={!cardsBusy && !facetsLoading ? 'discover' : undefined}
        >
          {/* Filters Sidebar */}
          <div
            className="hidden w-64 overflow-y-auto border-r border-gray-200 p-6 md:block"
            data-tour={facets.length > 0 ? TOUR_TARGET.discoverFilters : undefined}
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {/* The page title ("Explore Content") lives in the navbar's left cluster. */}
            <div className="mb-6">
              <DiscoverFacetsFilter />
            </div>
          </div>

          {/* Main Content */}
          <div
            className="flex-1 overflow-y-auto px-3 pt-4 pb-16 sm:px-4 md:px-6 md:pt-6 md:pb-6"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <div className="w-full pb-16">
              <div className="mb-4 flex items-center justify-end gap-2 md:hidden">
                <Button variant="outline" size="sm" onClick={() => setFilterDrawerOpen(true)}>
                  <Filter className="mr-2 h-4 w-4" />
                  Filter
                </Button>
              </div>
              {filterDrawerOpen && <DiscoverFilterDrawer />}
              {/* Content Type Filter */}
              {!isEmpty(selectedFacets) && (
                <div className="mb-6 flex items-center gap-3">
                  {Object.keys(selectedFacets).map((selectedFacet: string, index: number) => {
                    if (selectedFacets?.[selectedFacet]?.length === 0) {
                      return;
                    }
                    // Chips read as standalone values ("Courses",
                    // "Enrolled", "Recommended") — the term IS the label,
                    // so no facet prefix for these.
                    const hideFacetPrefix =
                      selectedFacet === 'content' || selectedFacet === ENROLLMENT_FACET_SLUG;
                    return (
                      <div
                        key={`selected-facet-${selectedFacet}-${index}`}
                        className="flex items-center rounded-md bg-gray-100 px-3 py-1 text-sm"
                      >
                        {!hideFacetPrefix && (
                          <span className="mr-1 text-gray-600 capitalize">{selectedFacet}:</span>
                        )}
                        {selectedFacets?.[selectedFacet]?.map(
                          (selectedTerm: string, index: number) => (
                            <React.Fragment key={index}>
                              <span className="ml-1 text-gray-600 capitalize">{selectedTerm}</span>
                              <button
                                onClick={() => handleSelectFacets(selectedFacet, selectedTerm)}
                                className="ml-1 text-gray-400 hover:text-gray-600"
                                aria-label={`Remove filter ${selectedFacet}: ${selectedTerm}`}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </React.Fragment>
                          ),
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {/* Wait for the unfiltered catalog probe (`facetsLoading`)
                  before picking an empty state, so a filter-specific
                  message never flashes when the catalog is truly empty. */}
              {!cardsBusy &&
                !facetsLoading &&
                ((isError && !userContentOnly) || displayCards?.length === 0) &&
                (catalogEmpty || (!userContentOnly && !isError && !hasActiveFilters) ? (
                  // A truly empty catalog: no filter combination (enrolled,
                  // recommended, search, facets) can match anything — invite
                  // admins to create the first course, others to contact
                  // support.
                  <NoCoursesEmptyBox />
                ) : (
                  <DefaultEmptyBox
                    message={
                      enrolledOnly
                        ? 'No enrolled content found.'
                        : recommendedOnly
                          ? 'No recommended content found.'
                          : 'No content found.'
                    }
                  />
                ))}

              {/* Course Grid */}
              <div className="grid w-full grid-cols-1 gap-4 overflow-hidden min-[450px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {cardsBusy && <SkeletonMultiplier multiplier={10} Skeleton={CourseCardSkeleton} />}
                {!cardsBusy &&
                  displayCards.length > 0 &&
                  displayCards.map((card, index) => (
                    <div key={`content-${card.id || index}`} className="w-full">
                      <DiscoverContentCard content={card} />
                    </div>
                  ))}
              </div>

              {/* Pagination — the user-scoped views list everything at once */}
              <div className={`mt-8 mb-6 ${userContentOnly ? 'hidden' : 'flex'} justify-end`}>
                <AccessiblePaginate
                  className="flex items-center space-x-2"
                  pageClassName="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
                  activeClassName="bg-amber-50 text-amber-600 hover:bg-amber-100"
                  previousClassName="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
                  nextClassName="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
                  breakClassName="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
                  pageCount={pagination?.total_pages || Math.ceil((pagination?.count || 1) / limit)}
                  pageRangeDisplayed={3}
                  marginPagesDisplayed={1}
                  previousLabel="Previous"
                  nextLabel="Next"
                  onPageChange={(data) => {
                    setPage(data.selected + 1);
                  }}
                />
              </div>
            </div>
          </div>
        </main>
      </FacetFilterContext.Provider>
    </>
  );
}

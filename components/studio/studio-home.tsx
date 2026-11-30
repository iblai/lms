'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Filter, GraduationCap, Layers, Plus, Search, X } from 'lucide-react';
import { useCanCreateCourse } from '@/components/course-creation-access-guard';
import { CourseCreationModal } from '@/components/course-creation/course-creation-modal';
import { CourseCardSkeleton } from '@/components/course-card-skeleton';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import { DiscoverContentCard } from '@/components/discover-content-card';
import { DiscoverFacetsFilter } from '@/components/discover-facets-filter';
import { DiscoverFilterDrawer } from '@/components/discover-filter-drawer';
import { SkeletonMultiplier } from '@/components/skeleton-multiplier';
import { StudioContentFilter } from '@/components/studio/studio-content-filter';
import {
  ProgramCreationModal,
  type CreatedProgram,
} from '@/components/studio/program-creation-modal';
import { Button } from '@/components/ui/button';
import AccessiblePaginate from '@/components/ui/accessible-paginate';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { FacetFilterContext } from '@/contexts/facet-filter-context';
import { useDiscover } from '@/hooks/discover/use-discover';
import { useTenantParam } from '@/hooks/use-tenant-param';
import type { DiscoverContentCardProps } from '@/types/discover';
import { parseStudioViews, studioCoursePath, type StudioView } from '@/utils/studio';

const PAGE_SIZE = 12;

// The Content checkboxes pick the content types and Studio is always the
// tenant's own catalog, so neither facet belongs in the filter list.
const HIDDEN_FACETS = new Set(['content', 'providers']);
// The search box and the Content checkboxes own these; the chips show the rest.
const UNCHIPPED_FACETS = new Set(['q', 'content']);

const PRIMARY_BUTTON_CLASS =
  'bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)]';
const PAGINATE_ITEM_CLASS =
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3';

const programCard = (program: CreatedProgram): DiscoverContentCardProps => ({
  id: program.program_id,
  title: program.name || program.program_id,
  contentType: 'program',
  url: '',
  image: '',
});

/**
 * The native Studio landing page: the tenant's courses and programs as
 * catalog cards with the catalog's filters, plus the entry points to create
 * either. A course opens its Studio pages; a program opens its own page,
 * where admins already edit it.
 */
export function StudioHome() {
  const tenant = useTenantParam();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { canCreateCourse } = useCanCreateCourse();

  const contentParam = searchParams?.get('content');
  const views = useMemo(() => parseStudioViews(contentParam), [contentParam]);
  const viewsKey = views.join(',');
  const showsCourses = views.includes('courses');
  const showsPrograms = views.includes('programs');
  const [initialFacets] = useState(() => ({ content: views }));
  const {
    facets,
    filteredFacets,
    contentsLoading,
    facetsLoading,
    isError,
    handleToggleFacet,
    handleSelectFacets,
    selectedFacets,
    isFacetTermSelected,
    handleFilterFacets,
    setSelectedFacets,
    displayCards,
    pagination,
    page,
    setPage,
  } = useDiscover({
    limit: PAGE_SIZE,
    initialFacets,
    recommendationBadges: false,
    accessFacet: false,
    tenantOnly: true,
  });

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [programModalOpen, setProgramModalOpen] = useState(false);
  // The search index lists a new program only after it is re-indexed; until
  // then the one just created is shown from here.
  const [createdPrograms, setCreatedPrograms] = useState<CreatedProgram[]>([]);

  // The Content checkboxes decide the content types; changing them starts a
  // fresh search.
  useEffect(() => {
    setSearch('');
    setSelectedFacets((previous) => ({ ...previous, content: viewsKey.split(','), q: [] }));
    setPage(1);
  }, [viewsKey, setSelectedFacets, setPage]);

  const applySearch = (value: string) => {
    setSearch(value);
    const term = value.trim();
    setSelectedFacets((previous) => ({ ...previous, q: term ? [term] : [] }));
    setPage(1);
  };

  const selectViews = (next: StudioView[]) => {
    const value = next.join(',');
    router.replace(value === 'courses' ? pathname : `${pathname}?content=${value}`, {
      scroll: false,
    });
  };

  const openCard = (card: DiscoverContentCardProps) => {
    router.push(
      card.contentType === 'program'
        ? `/platform/${tenant}/programs/${encodeURIComponent(card.id)}`
        : studioCoursePath(tenant, card.id),
    );
  };

  const visibleFacets = useMemo(
    () => facets.filter((facet) => !HIDDEN_FACETS.has(facet.slug)),
    [facets],
  );
  const visibleFilteredFacets = useMemo(
    () => filteredFacets.filter((facet) => !HIDDEN_FACETS.has(facet.slug)),
    [filteredFacets],
  );
  const chips = Object.entries(selectedFacets ?? {}).filter(
    ([slug, terms]) => !UNCHIPPED_FACETS.has(slug) && (terms?.length ?? 0) > 0,
  );
  const hasActiveFilters = chips.length > 0 || search.trim() !== '';

  const cards = useMemo<DiscoverContentCardProps[]>(() => {
    // Whether the author is enrolled is beside the point here.
    const listed = displayCards.map((card) => ({ ...card, enrolled: false, recommended: false }));
    if (!showsPrograms || page !== 1 || hasActiveFilters) return listed;
    const listedIds = new Set(listed.map((card) => card.id));
    return [
      ...createdPrograms.filter((program) => !listedIds.has(program.program_id)).map(programCard),
      ...listed,
    ];
  }, [showsPrograms, page, hasActiveFilters, displayCards, createdPrograms]);

  const noun =
    showsCourses && showsPrograms ? 'courses and programs' : showsCourses ? 'courses' : 'programs';
  const busy = contentsLoading || facetsLoading;
  const pageCount = pagination?.total_pages || Math.ceil((pagination?.count || 1) / PAGE_SIZE);

  return (
    <FacetFilterContext.Provider
      value={{
        facetsLoading,
        isError,
        filteredFacets: visibleFilteredFacets,
        facets: visibleFacets,
        handleToggleFacet,
        handleFilterFacets,
        isFacetTermSelected,
        handleSelectFacets,
        filterDrawerOpen,
        setFilterDrawerOpen,
      }}
    >
      <main className="flex flex-1 overflow-hidden" data-testid="studio-home">
        <aside
          className="hidden w-64 overflow-y-auto border-r border-gray-200 p-6 md:block"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          data-testid="studio-filters"
        >
          {/* The page title ("Studio") lives in the navbar's left cluster. */}
          <StudioContentFilter name="studio-content" views={views} onChange={selectViews} />
          <DiscoverFacetsFilter />
        </aside>

        <div
          className="flex-1 overflow-y-auto px-3 pt-4 pb-16 sm:px-4 md:px-6 md:pt-6 md:pb-6"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(event) => applySearch(event.target.value)}
                placeholder={`Search ${noun}`}
                aria-label={`Search ${noun}`}
                className="h-9 pl-9"
              />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="md:hidden"
                onClick={() => setFilterDrawerOpen(true)}
              >
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
              {canCreateCourse &&
                (showsCourses && showsPrograms ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" className={PRIMARY_BUTTON_CLASS}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create
                        <ChevronDown className="ml-2 h-4 w-4" aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onSelect={() => setCourseModalOpen(true)}>
                        <GraduationCap className="mr-2 h-4 w-4 text-gray-500" aria-hidden />
                        Course
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setProgramModalOpen(true)}>
                        <Layers className="mr-2 h-4 w-4 text-gray-500" aria-hidden />
                        Program
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button
                    size="sm"
                    onClick={() =>
                      showsCourses ? setCourseModalOpen(true) : setProgramModalOpen(true)
                    }
                    className={PRIMARY_BUTTON_CLASS}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    {showsCourses ? 'Create Course' : 'Create Program'}
                  </Button>
                ))}
            </div>
          </div>
          {filterDrawerOpen && (
            <DiscoverFilterDrawer title="Studio">
              <StudioContentFilter
                name="studio-content-drawer"
                views={views}
                onChange={selectViews}
              />
            </DiscoverFilterDrawer>
          )}

          {chips.length > 0 && (
            <div
              className="mb-6 flex flex-wrap items-center gap-3"
              data-testid="studio-filter-chips"
            >
              {chips.map(([slug, terms]) => (
                <div
                  key={`selected-facet-${slug}`}
                  className="flex items-center rounded-md bg-gray-100 px-3 py-1 text-sm"
                >
                  <span className="mr-1 text-gray-600 capitalize">{slug}:</span>
                  {terms.map((term) => (
                    <span key={term} className="flex items-center">
                      <span className="ml-1 text-gray-600 capitalize">{term}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectFacets(slug, term)}
                        className="ml-1 text-gray-400 hover:text-gray-600"
                        aria-label={`Remove filter ${slug}: ${term}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}

          <div role="tabpanel">
            {!busy && isError && (
              <DefaultEmptyBox message={`We couldn't load your ${noun}. Please try again.`} />
            )}
            {!busy && !isError && cards.length === 0 && (
              <DefaultEmptyBox
                message={hasActiveFilters ? `No ${noun} match your filters.` : `No ${noun} yet.`}
              />
            )}
            <div className="grid w-full grid-cols-1 gap-4 overflow-hidden min-[450px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {busy && <SkeletonMultiplier multiplier={10} Skeleton={CourseCardSkeleton} />}
              {!busy &&
                !isError &&
                cards.map((card, index) => (
                  <div key={`content-${card.id || index}`} className="w-full">
                    <DiscoverContentCard content={card} onClick={() => openCard(card)} />
                  </div>
                ))}
            </div>
            {!busy && !isError && pageCount > 1 && (
              <div className="mt-8 mb-6 flex justify-end">
                <AccessiblePaginate
                  className="flex items-center space-x-2"
                  pageClassName={PAGINATE_ITEM_CLASS}
                  activeClassName="bg-amber-50 text-amber-600 hover:bg-amber-100"
                  previousClassName={PAGINATE_ITEM_CLASS}
                  nextClassName={PAGINATE_ITEM_CLASS}
                  breakClassName={PAGINATE_ITEM_CLASS}
                  pageCount={pageCount}
                  forcePage={page - 1}
                  pageRangeDisplayed={3}
                  marginPagesDisplayed={1}
                  previousLabel="Previous"
                  nextLabel="Next"
                  onPageChange={(data) => setPage(data.selected + 1)}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <CourseCreationModal
        open={courseModalOpen}
        onOpenChange={setCourseModalOpen}
        onCreated={(courseKey) => router.push(studioCoursePath(tenant, courseKey))}
      />
      <ProgramCreationModal
        open={programModalOpen}
        onOpenChange={setProgramModalOpen}
        onCreated={(program) => {
          setCreatedPrograms((previous) => [program, ...previous]);
          setProgramModalOpen(false);
        }}
      />
    </FacetFilterContext.Provider>
  );
}

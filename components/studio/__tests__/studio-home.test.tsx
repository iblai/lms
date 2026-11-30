import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const nav = vi.hoisted(() => ({ search: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => '/platform/acme/studio',
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));

const state = vi.hoisted(() => ({ canCreateCourse: true }));
vi.mock('@/components/course-creation-access-guard', () => ({
  useCanCreateCourse: () => ({ canCreateCourse: state.canCreateCourse }),
}));

const discover = vi.hoisted(() => ({ current: {} as any }));
const mockUseDiscover = vi.fn();
vi.mock('@/hooks/discover/use-discover', () => ({
  useDiscover: (...args: unknown[]) => mockUseDiscover(...args),
}));
vi.mock('@/components/discover-content-card', () => ({
  DiscoverContentCard: ({ content, onClick }: any) => (
    <button
      data-testid="card"
      data-type={content.contentType}
      data-enrolled={String(!!content.enrolled)}
      onClick={onClick}
    >
      {content.title}
    </button>
  ),
}));
vi.mock('@/components/discover-facets-filter', async () => {
  const React = await import('react');
  const { FacetFilterContext } = await import('@/contexts/facet-filter-context');
  return {
    DiscoverFacetsFilter: () => {
      const context = React.useContext(FacetFilterContext);
      return (
        <div
          data-testid="facets"
          data-slugs={context.facets.map((facet) => facet.slug).join(',')}
          data-filtered={context.filteredFacets.map((facet) => facet.slug).join(',')}
        />
      );
    },
  };
});
vi.mock('@/components/discover-filter-drawer', async () => {
  const React = await import('react');
  const { FacetFilterContext } = await import('@/contexts/facet-filter-context');
  return {
    DiscoverFilterDrawer: ({ title, children }: { title: string; children?: React.ReactNode }) => {
      const context = React.useContext(FacetFilterContext);
      return context.filterDrawerOpen ? (
        <div data-testid="drawer">
          {title}
          {children}
          <button onClick={() => context.setFilterDrawerOpen(false)}>close drawer</button>
        </div>
      ) : null;
    },
  };
});
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => <div data-testid="create-menu">{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => children,
  DropdownMenuContent: ({ children }: any) => <div role="menu">{children}</div>,
  DropdownMenuItem: ({ children, onSelect }: any) => (
    <button role="menuitem" onClick={() => onSelect?.()}>
      {children}
    </button>
  ),
}));
vi.mock('@/components/skeleton-multiplier', () => ({
  SkeletonMultiplier: ({ multiplier }: { multiplier: number }) => (
    <div data-testid="skeletons" data-count={multiplier} />
  ),
}));
vi.mock('@/components/course-card-skeleton', () => ({ CourseCardSkeleton: () => null }));
vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: { message: string }) => <div data-testid="empty">{message}</div>,
}));
vi.mock('@/components/ui/accessible-paginate', () => ({
  default: ({ pageCount, forcePage, onPageChange }: any) => (
    <div data-testid="paginate" data-pages={pageCount} data-page={forcePage}>
      <button onClick={() => onPageChange({ selected: 1 })}>page 2</button>
    </div>
  ),
}));
vi.mock('@/components/course-creation/course-creation-modal', () => ({
  CourseCreationModal: ({ open, onCreated }: any) =>
    open ? (
      <button data-testid="course-modal" onClick={() => onCreated('course-v1:org1+NEW+1')}>
        course modal
      </button>
    ) : null,
}));
vi.mock('@/components/studio/program-creation-modal', () => ({
  ProgramCreationModal: ({ open, onCreated }: any) =>
    open ? (
      <>
        <button
          data-testid="program-modal"
          onClick={() =>
            onCreated({ program_id: 'new', program_key: 'program-v1:org1+new', name: 'New' })
          }
        >
          program modal
        </button>
        <button
          data-testid="program-modal-indexed"
          onClick={() =>
            onCreated({ program_id: 'p1', program_key: 'program-v1:org1+p1', name: 'Dup' })
          }
        >
          indexed
        </button>
      </>
    ) : null,
}));

import { StudioHome } from '../studio-home';

const card = (id: string, title: string, contentType = 'course') => ({
  id,
  title,
  contentType,
  url: '',
  image: '',
});

describe('StudioHome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nav.search = '';
    state.canCreateCourse = true;
    discover.current = {
      facets: [
        { slug: 'content', label: 'Content', terms: [] },
        { slug: 'providers', label: 'Providers', terms: [] },
        { slug: 'language', label: 'Language', terms: [{ key: 'en', count: 2 }] },
      ],
      filteredFacets: [
        { slug: 'content', label: 'Content', terms: [] },
        { slug: 'level', label: 'Level', terms: [] },
      ],
      contentsLoading: false,
      facetsLoading: false,
      isError: false,
      handleToggleFacet: vi.fn(),
      handleSelectFacets: vi.fn(),
      selectedFacets: { content: ['courses'], q: [], language: ['en'], level: [] },
      isFacetTermSelected: vi.fn(),
      handleFilterFacets: vi.fn(),
      setSelectedFacets: vi.fn(),
      displayCards: [card('course-v1:org1+A+1', 'Algebra'), card('course-v1:org1+B+1', 'Biology')],
      pagination: { count: 2, current_page: 1, total_pages: 1 },
      page: 1,
      setPage: vi.fn(),
    };
    mockUseDiscover.mockImplementation(() => discover.current);
  });

  const cards = () => screen.getAllByTestId('card');
  const lastUpdater = () =>
    discover.current.setSelectedFacets.mock.calls.at(-1)[0] as (
      previous: Record<string, string[]>,
    ) => Record<string, string[]>;

  it('searches the tenant catalog for the tab content with the Studio options', () => {
    render(<StudioHome />);
    expect(mockUseDiscover).toHaveBeenCalledWith({
      limit: 12,
      initialFacets: { content: ['courses'] },
      recommendationBadges: false,
      accessFacet: false,
      tenantOnly: true,
    });
    // The tab also re-applies itself after mount, with a clean search.
    expect(lastUpdater()({ language: ['en'], q: ['old'] })).toEqual({
      language: ['en'],
      content: ['courses'],
      q: [],
    });
    expect(discover.current.setPage).toHaveBeenCalledWith(1);
  });

  it('lists the cards without enrollment pills and opens a course in Studio', () => {
    discover.current.displayCards[0].enrolled = true;
    render(<StudioHome />);
    expect(cards()).toHaveLength(2);
    expect(cards()[0]).toHaveAttribute('data-enrolled', 'false');
    fireEvent.click(cards()[0]);
    expect(mockPush).toHaveBeenCalledWith(
      '/platform/acme/studio/courses/course-v1%3Aorg1%2BA%2B1/details',
    );
  });

  it('opens a program on its page by program ID', () => {
    nav.search = 'content=programs';
    discover.current.displayCards = [card('p 1', 'Program One', 'program')];
    render(<StudioHome />);
    const filters = within(screen.getByTestId('studio-filters'));
    expect(filters.getByRole('checkbox', { name: 'Programs' })).toBeChecked();
    expect(filters.getByRole('checkbox', { name: 'Courses' })).not.toBeChecked();
    fireEvent.click(cards()[0]);
    expect(mockPush).toHaveBeenCalledWith('/platform/acme/programs/p%201');
  });

  it('hides the content and provider facets from the filters', () => {
    render(<StudioHome />);
    expect(screen.getByTestId('facets')).toHaveAttribute('data-slugs', 'language');
    expect(screen.getByTestId('facets')).toHaveAttribute('data-filtered', 'level');
  });

  it('shows chips for the selected facets, except the search and the tab', () => {
    render(<StudioHome />);
    const chips = screen.getByTestId('studio-filter-chips');
    expect(chips).toHaveTextContent('language:');
    expect(chips).toHaveTextContent('en');
    expect(chips).not.toHaveTextContent('content');
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter language: en' }));
    expect(discover.current.handleSelectFacets).toHaveBeenCalledWith('language', 'en');
  });

  it('turns the search box into the q facet and goes back to page 1', () => {
    render(<StudioHome />);
    fireEvent.change(screen.getByLabelText('Search courses'), { target: { value: ' alg ' } });
    expect(lastUpdater()({ content: ['courses'] })).toEqual({ content: ['courses'], q: ['alg'] });
    expect(discover.current.setPage).toHaveBeenLastCalledWith(1);

    fireEvent.change(screen.getByLabelText('Search courses'), { target: { value: '' } });
    expect(lastUpdater()({ q: ['alg'] })).toEqual({ q: [] });
  });

  it('selects content types through the URL from the Content checkboxes', () => {
    const { unmount } = render(<StudioHome />);
    const filters = () => within(screen.getByTestId('studio-filters'));
    expect(filters().getByRole('checkbox', { name: 'Courses' })).toBeChecked();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    fireEvent.click(filters().getByRole('checkbox', { name: 'Programs' }));
    expect(mockReplace).toHaveBeenCalledWith('/platform/acme/studio?content=courses,programs', {
      scroll: false,
    });
    unmount();

    nav.search = 'content=programs,courses';
    render(<StudioHome />);
    expect(mockUseDiscover).toHaveBeenLastCalledWith(
      expect.objectContaining({ initialFacets: { content: ['courses', 'programs'] } }),
    );
    fireEvent.click(filters().getByRole('checkbox', { name: 'Programs' }));
    expect(mockReplace).toHaveBeenCalledWith('/platform/acme/studio', { scroll: false });
  });

  it('searches courses and programs together when both are selected', () => {
    nav.search = 'content=courses,programs';
    render(<StudioHome />);
    expect(screen.getByLabelText('Search courses and programs')).toBeInTheDocument();
    expect(lastUpdater()({})).toEqual({ content: ['courses', 'programs'], q: [] });
  });

  it('offers a Course or Program menu behind Create when both are selected', () => {
    nav.search = 'content=courses,programs';
    render(<StudioHome />);
    expect(screen.queryByRole('button', { name: 'Create Course' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Course' }));
    expect(screen.getByTestId('course-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Program' }));
    expect(screen.getByTestId('program-modal')).toBeInTheDocument();
  });

  it('shows skeletons while loading', () => {
    discover.current.contentsLoading = true;
    render(<StudioHome />);
    expect(screen.getByTestId('skeletons')).toHaveAttribute('data-count', '10');
    expect(screen.queryByTestId('card')).not.toBeInTheDocument();
  });

  it('shows an error, and empty states with and without filters', () => {
    discover.current.isError = true;
    const { unmount } = render(<StudioHome />);
    expect(screen.getByTestId('empty')).toHaveTextContent("We couldn't load your courses.");
    unmount();

    discover.current.isError = false;
    discover.current.displayCards = [];
    const second = render(<StudioHome />);
    expect(screen.getByTestId('empty')).toHaveTextContent('No courses match your filters.');
    second.unmount();

    discover.current.selectedFacets = { content: ['courses'] };
    render(<StudioHome />);
    expect(screen.getByTestId('empty')).toHaveTextContent('No courses yet.');
  });

  it('paginates when there is more than one page', () => {
    discover.current.pagination = { count: 30, current_page: 1, total_pages: 3 };
    discover.current.page = 2;
    render(<StudioHome />);
    expect(screen.getByTestId('paginate')).toHaveAttribute('data-pages', '3');
    expect(screen.getByTestId('paginate')).toHaveAttribute('data-page', '1');
    fireEvent.click(screen.getByRole('button', { name: 'page 2' }));
    expect(discover.current.setPage).toHaveBeenCalledWith(2);
  });

  it('works out the page count from the total when the API gives no page count', () => {
    discover.current.pagination = { count: 25, current_page: 1 };
    render(<StudioHome />);
    expect(screen.getByTestId('paginate')).toHaveAttribute('data-pages', '3');
  });

  it('creates a course and opens its Studio pages', () => {
    render(<StudioHome />);
    fireEvent.click(screen.getByRole('button', { name: 'Create Course' }));
    fireEvent.click(screen.getByTestId('course-modal'));
    expect(mockPush).toHaveBeenCalledWith(
      '/platform/acme/studio/courses/course-v1%3Aorg1%2BNEW%2B1/details',
    );
  });

  it('shows a newly created program ahead of the indexed ones, without duplicates', () => {
    nav.search = 'content=programs';
    discover.current.selectedFacets = { content: ['programs'] };
    discover.current.displayCards = [card('p1', 'Program One', 'program')];
    render(<StudioHome />);
    fireEvent.click(screen.getByRole('button', { name: 'Create Program' }));
    fireEvent.click(screen.getByTestId('program-modal'));
    expect(cards().map((entry) => entry.textContent)).toEqual(['New', 'Program One']);
    expect(screen.queryByTestId('program-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Create Program' }));
    fireEvent.click(screen.getByTestId('program-modal-indexed'));
    expect(cards()).toHaveLength(2);
  });

  it('hides the create button from people who cannot create', () => {
    state.canCreateCourse = false;
    render(<StudioHome />);
    expect(screen.queryByRole('button', { name: 'Create Course' })).not.toBeInTheDocument();
  });

  it('opens the filter drawer on mobile, with the Content filter inside', () => {
    render(<StudioHome />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.getByTestId('drawer')).toHaveTextContent('Studio');
    const drawer = within(screen.getByTestId('drawer'));
    fireEvent.click(drawer.getByRole('checkbox', { name: 'Programs' }));
    expect(mockReplace).toHaveBeenCalledWith('/platform/acme/studio?content=courses,programs', {
      scroll: false,
    });
    fireEvent.click(screen.getByRole('button', { name: 'close drawer' }));
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const mockHandleToggleFacet = vi.fn();
const mockHandleFilterFacets = vi.fn();
const mockIsFacetTermSelected = vi.fn(() => false);
const mockHandleSelectFacets = vi.fn();

vi.mock('@/contexts/facet-filter-context', async () => {
  const { createContext } = await import('react');
  return {
    FacetFilterContext: createContext({
      facetsLoading: false,
      isError: false,
      facets: [],
      handleToggleFacet: () => {},
      handleFilterFacets: () => {},
      isFacetTermSelected: () => false,
      handleSelectFacets: () => {},
    }),
  };
});

vi.mock('../skeleton-multiplier', () => ({
  SkeletonMultiplier: ({ multiplier }: any) => (
    <div data-testid="skeleton-multiplier">{multiplier} skeletons</div>
  ),
}));

vi.mock('../skeleton-discover-filter-box', () => ({
  SkeletonDiscoverFilterBox: () => <div data-testid="skeleton-filter-box" />,
}));

vi.mock('../default-empty-box', () => ({
  DefaultEmptyBox: ({ message, testId }: any) => (
    <div data-testid="default-empty-box" data-test-id-prop={testId}>
      {message}
    </div>
  ),
}));

import { DiscoverFacetsFilter } from '../discover-facets-filter';
import { FacetFilterContext } from '@/contexts/facet-filter-context';

const getDefaultContextValue = () => ({
  facetsLoading: false,
  isError: false,
  facets: [] as any[],
  filteredFacets: [] as any[],
  handleToggleFacet: mockHandleToggleFacet,
  handleFilterFacets: mockHandleFilterFacets,
  isFacetTermSelected: mockIsFacetTermSelected,
  handleSelectFacets: mockHandleSelectFacets,
});

const renderWithContext = (contextOverrides: Record<string, any> = {}) => {
  const value = {
    ...getDefaultContextValue(),
    ...contextOverrides,
    // Unless a test narrows it explicitly, the filtered list mirrors the
    // full one — matching the hook's initial state.
    filteredFacets: contextOverrides.filteredFacets ?? contextOverrides.facets ?? [],
  };
  return render(
    <FacetFilterContext.Provider value={value as any}>
      <DiscoverFacetsFilter />
    </FacetFilterContext.Provider>,
  );
};

describe('DiscoverFacetsFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeletons when facetsLoading is true', () => {
    renderWithContext({ facetsLoading: true });
    expect(screen.getByTestId('skeleton-multiplier')).toBeInTheDocument();
  });

  it('renders the empty box when not loading and error', () => {
    renderWithContext({ facetsLoading: false, isError: true });
    expect(screen.getByTestId('default-empty-box')).toHaveTextContent('No content filters found.');
    // Kept apart from the page's own empty state, which e2e looks up as `empty-box`.
    expect(screen.getByTestId('default-empty-box')).toHaveAttribute(
      'data-test-id-prop',
      'facets-empty',
    );
  });

  it('renders the empty box when not loading, no error, and empty facets', () => {
    renderWithContext({ facetsLoading: false, isError: false, facets: [] });
    expect(screen.getByTestId('default-empty-box')).toBeInTheDocument();
  });

  it('renders facets when data is available', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: false,
        terms: [
          { key: 'math', count: 5 },
          { key: 'science', count: 3 },
        ],
      },
    ];
    renderWithContext({ facets });
    expect(screen.getByText('Category')).toBeInTheDocument();
  });

  it('shows terms when facet is expanded', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [
          { key: 'math', count: 5 },
          { key: 'science', count: 3 },
        ],
      },
    ];
    renderWithContext({ facets });
    expect(screen.getByText('math (5)')).toBeInTheDocument();
    expect(screen.getByText('science (3)')).toBeInTheDocument();
  });

  it('renders a term without a count when the count is not known yet', () => {
    const facets = [
      {
        slug: 'enrollment',
        label: 'Access',
        expanded: true,
        terms: [{ key: 'Enrolled' }, { key: 'Recommended', count: 0 }],
      },
    ];
    renderWithContext({ facets });
    expect(screen.getByText('Enrolled')).toBeInTheDocument();
    expect(screen.getByText('Recommended (0)')).toBeInTheDocument();
  });

  it('does not show terms when facet is collapsed', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: false,
        terms: [{ key: 'math', count: 5 }],
      },
    ];
    renderWithContext({ facets });
    expect(screen.queryByText('math (5)')).not.toBeInTheDocument();
  });

  it('calls handleToggleFacet when facet header is clicked', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: false,
        terms: [],
      },
    ];
    renderWithContext({ facets });
    fireEvent.click(screen.getByText('Category'));
    expect(mockHandleToggleFacet).toHaveBeenCalledWith('category');
  });

  it('calls handleFilterFacets when filter input changes', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [],
      },
    ];
    renderWithContext({ facets });
    const input = screen.getByPlaceholderText('Filter');
    fireEvent.change(input, { target: { value: 'test' } });
    expect(mockHandleFilterFacets).toHaveBeenCalledWith('category', 'test');
  });

  it('calls handleSelectFacets when checkbox is changed', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [{ key: 'math', count: 5 }],
      },
    ];
    renderWithContext({ facets });
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(mockHandleSelectFacets).toHaveBeenCalledWith('category', 'math');
  });

  it('checks checkbox when isFacetTermSelected returns true', () => {
    mockIsFacetTermSelected.mockReturnValue(true);
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [{ key: 'math', count: 5 }],
      },
    ];
    renderWithContext({ facets });
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
  });

  it('renders multiple facets', () => {
    const facets = [
      { slug: 'category', label: 'Category', expanded: false, terms: [] },
      { slug: 'level', label: 'Level', expanded: false, terms: [] },
    ];
    renderWithContext({ facets });
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Level')).toBeInTheDocument();
  });

  it('renders the term lists from filteredFacets (per-facet search results)', () => {
    const facets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [
          { key: 'math', count: 5 },
          { key: 'science', count: 3 },
        ],
      },
    ];
    const filteredFacets = [
      {
        slug: 'category',
        label: 'Category',
        expanded: true,
        terms: [{ key: 'math', count: 5 }],
      },
    ];
    renderWithContext({ facets, filteredFacets });
    expect(screen.getByText('math (5)')).toBeInTheDocument();
    expect(screen.queryByText('science (3)')).not.toBeInTheDocument();
  });
});

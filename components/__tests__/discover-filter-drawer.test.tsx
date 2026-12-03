import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('@/contexts/facet-filter-context', async () => {
  const { createContext } = await import('react');
  return {
    FacetFilterContext: createContext({
      filterDrawerOpen: false,
      setFilterDrawerOpen: () => {},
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

vi.mock('@/components/ui/sheet', () => ({
  Sheet: ({ children, open }: any) => (open ? <div data-testid="sheet">{children}</div> : null),
  SheetContent: ({ children }: any) => <div data-testid="sheet-content">{children}</div>,
  SheetHeader: ({ children }: any) => <div data-testid="sheet-header">{children}</div>,
  SheetTitle: ({ children }: any) => <h2>{children}</h2>,
}));

vi.mock('../discover-facets-filter', () => ({
  DiscoverFacetsFilter: () => <div data-testid="discover-facets-filter" />,
}));

import { DiscoverFilterDrawer } from '../discover-filter-drawer';
import { FacetFilterContext } from '@/contexts/facet-filter-context';

const getDefaultContextValue = () => ({
  filterDrawerOpen: false,
  setFilterDrawerOpen: vi.fn(),
  facetsLoading: false,
  isError: false,
  facets: [],
  handleToggleFacet: vi.fn(),
  handleFilterFacets: vi.fn(),
  isFacetTermSelected: vi.fn(),
  handleSelectFacets: vi.fn(),
});

const renderWithContext = (contextOverrides = {}, title?: string, children?: React.ReactNode) => {
  const value = { ...getDefaultContextValue(), ...contextOverrides };
  return render(
    <FacetFilterContext.Provider value={value as any}>
      <DiscoverFilterDrawer title={title}>{children}</DiscoverFilterDrawer>
    </FacetFilterContext.Provider>,
  );
};

describe('DiscoverFilterDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render sheet content when closed', () => {
    renderWithContext({ filterDrawerOpen: false });
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument();
  });

  it('renders sheet content when open', () => {
    renderWithContext({ filterDrawerOpen: true });
    expect(screen.getByTestId('sheet')).toBeInTheDocument();
    expect(screen.getByText('Explore Content')).toBeInTheDocument();
  });

  it('takes a title for pages other than the catalog', () => {
    renderWithContext({ filterDrawerOpen: true }, 'Studio');
    expect(screen.getByText('Studio')).toBeInTheDocument();
    expect(screen.queryByText('Explore Content')).not.toBeInTheDocument();
  });

  it('renders extra controls above the facet filters', () => {
    renderWithContext({ filterDrawerOpen: true }, undefined, <div data-testid="extra" />);
    const content = screen.getByTestId('sheet-content');
    const extra = screen.getByTestId('extra');
    const facets = screen.getByTestId('discover-facets-filter');
    expect(content).toContainElement(extra);
    expect(extra.compareDocumentPosition(facets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders DiscoverFacetsFilter inside the drawer', () => {
    renderWithContext({ filterDrawerOpen: true });
    expect(screen.getByTestId('discover-facets-filter')).toBeInTheDocument();
  });
});

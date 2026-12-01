import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const search = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/search/use-personnalized-catalog', () => ({
  usePersonnalizedCatalog: () => ({ handleSearch: search }),
}));
vi.mock('@/hooks/use-debounced-value', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'ada' }));

import { CatalogItemPicker, toCatalogPick } from '../catalog-item-picker';

const hits = (items: Array<Record<string, unknown>>) =>
  Promise.resolve({ data: { results: items.map((data) => ({ data })) } });

describe('toCatalogPick', () => {
  it('reduces a search hit to id and name, by content kind', () => {
    expect(toCatalogPick('courses', { data: { course_id: 'c1', name: 'Course' } })).toEqual({
      id: 'c1',
      name: 'Course',
    });
    expect(toCatalogPick('programs', { data: { program_id: 7, name: '' } })).toEqual({
      id: '7',
      name: '7',
    });
    expect(toCatalogPick('courses', { data: { name: 'no id' } })).toBeNull();
    expect(toCatalogPick('courses', undefined)).toBeNull();
    expect(toCatalogPick('courses', {})).toBeNull();
  });
});

describe('CatalogItemPicker', () => {
  beforeEach(() => {
    search.mockReset();
  });

  it('searches the tenant catalog on focus and adds a pick', async () => {
    search.mockReturnValue(
      hits([
        { course_id: 'c1', name: 'Course One' },
        { course_id: 'c2', name: 'Course Two' },
      ]),
    );
    const onChange = vi.fn();
    render(<CatalogItemPicker kind="courses" selected={[]} onChange={onChange} />);

    fireEvent.focus(screen.getByLabelText('Courses'));
    expect(await screen.findByText('Course One')).toBeInTheDocument();
    expect(search).toHaveBeenCalledWith({
      username: 'ada',
      tenant: 'acme',
      content: ['courses'],
      query: undefined,
      limit: 8,
    });

    fireEvent.click(screen.getByRole('button', { name: /Course Two/ }));
    expect(onChange).toHaveBeenCalledWith([{ id: 'c2', name: 'Course Two' }]);
  });

  it('searches with the typed query and hides already-selected items', async () => {
    search.mockReturnValue(
      hits([
        { program_id: 'p1', name: 'Prog' },
        { program_id: 'p2', name: 'Other' },
      ]),
    );
    const onChange = vi.fn();
    render(
      <CatalogItemPicker
        kind="programs"
        selected={[{ id: 'p1', name: 'Prog' }]}
        onChange={onChange}
      />,
    );
    expect(screen.getByTestId('programs-picker-selected')).toHaveTextContent('Prog');

    fireEvent.change(screen.getByLabelText('Programs'), { target: { value: 'pro' } });
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith(expect.objectContaining({ query: 'pro' })),
    );
    fireEvent.focus(screen.getByLabelText('Programs'));
    expect(await screen.findByText('Other')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Prog p1$/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Prog' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('tells the user when nothing matches, and shows a searching state first', async () => {
    let resolve: (value: unknown) => void = () => {};
    search.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<CatalogItemPicker kind="courses" selected={[]} onChange={() => {}} />);
    fireEvent.focus(screen.getByLabelText('Courses'));
    expect(await screen.findByText('Searching…')).toBeInTheDocument();
    resolve({ data: { results: [] } });
    expect(await screen.findByText('No courses match.')).toBeInTheDocument();
  });

  it('copes with a failed or empty search response', async () => {
    search.mockReturnValue(Promise.resolve(undefined));
    render(<CatalogItemPicker kind="courses" selected={[]} onChange={() => {}} />);
    fireEvent.focus(screen.getByLabelText('Courses'));
    expect(await screen.findByText('No courses match.')).toBeInTheDocument();
  });

  it('is read-only when disabled', () => {
    render(
      <CatalogItemPicker
        kind="courses"
        selected={[{ id: 'c1', name: 'Fixed' }]}
        onChange={() => {}}
        disabled
      />,
    );
    expect(screen.getByText('Fixed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Fixed' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Courses')).not.toBeInTheDocument();
    expect(search).not.toHaveBeenCalled();
  });
});

import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { buildFacets, matchesFacets, useCertificateFacets } from '../use-certificate-facets';

const credential = (overrides: Record<string, unknown> = {}) =>
  ({
    entityId: 'c1',
    name: 'Course Cert',
    description: 'For finishing',
    credentialType: 'COURSE_CERTIFICATE',
    signal: 'COURSE_PASSED',
    courses: [{ course_id: 'a', name: 'Course A' }],
    programs: [],
    pathways: [],
    ...overrides,
  }) as any;

const credentials = [
  credential(),
  credential({
    entityId: 'c2',
    name: 'Program Cert',
    description: null,
    credentialType: 'PROGRAM_CERTIFICATE',
    signal: 'COURSE_COMPLETED',
    courses: [],
    programs: [{ program_id: 'p', name: 'Program P' }],
  }),
  credential({
    entityId: 'c3',
    name: 'Second Course Cert',
    courses: [
      { course_id: 'a', name: 'Course A' },
      { course_id: 'b', name: 'Course B' },
    ],
    pathways: undefined,
    programs: undefined,
  }),
];

describe('buildFacets', () => {
  it('counts each term once per certificate, most common first, and drops empty facets', () => {
    const facets = buildFacets(credentials);
    expect(facets.map((facet) => facet.slug)).toEqual(['type', 'course', 'program', 'awarded']);
    expect(facets.find((f) => f.slug === 'course')!.terms).toEqual([
      { key: 'Course A', count: 2 },
      { key: 'Course B', count: 1 },
    ]);
    expect(facets.find((f) => f.slug === 'type')!.terms).toEqual([
      { key: 'Course certificate', count: 2 },
      { key: 'Program certificate', count: 1 },
    ]);
  });
});

describe('matchesFacets', () => {
  it('ORs terms within a facet and ANDs facets', () => {
    const [course, program] = credentials;
    expect(matchesFacets(course, {})).toBe(true);
    expect(matchesFacets(course, { type: ['Course certificate', 'Program certificate'] })).toBe(
      true,
    );
    expect(matchesFacets(program, { type: ['Program certificate'], course: ['Course A'] })).toBe(
      false,
    );
  });
});

describe('useCertificateFacets', () => {
  it('filters by search over name and description', () => {
    const { result, rerender } = renderHook(
      ({ search }) => useCertificateFacets(credentials, search),
      {
        initialProps: { search: '' },
      },
    );
    expect(result.current.filtered).toHaveLength(3);
    rerender({ search: ' finishing ' });
    expect(result.current.filtered.map((c) => c.entityId)).toEqual(['c1', 'c3']);
    rerender({ search: 'program' });
    expect(result.current.filtered.map((c) => c.entityId)).toEqual(['c2']);
  });

  it('selects and unselects terms, and clears them all', () => {
    const { result } = renderHook(() => useCertificateFacets(credentials, ''));
    act(() => result.current.handleSelectFacets('course', 'Course B'));
    expect(result.current.isFacetTermSelected('course', 'Course B')).toBe(true);
    expect(result.current.filtered.map((c) => c.entityId)).toEqual(['c3']);
    act(() => result.current.handleSelectFacets('course', 'Course A'));
    expect(result.current.selected).toEqual({ course: ['Course B', 'Course A'] });
    act(() => result.current.handleSelectFacets('course', 'Course B'));
    expect(result.current.selected).toEqual({ course: ['Course A'] });
    act(() => result.current.handleSelectFacets('course', 'Course A'));
    expect(result.current.selected).toEqual({});
    act(() => result.current.handleSelectFacets('type', 'Program certificate'));
    act(() => result.current.clearSelection());
    expect(result.current.selected).toEqual({});
    expect(result.current.isFacetTermSelected('type', 'Program certificate')).toBe(false);
  });

  it('collapses facets and narrows their terms', () => {
    const { result } = renderHook(() => useCertificateFacets(credentials, ''));
    expect(result.current.facets.every((facet) => facet.expanded)).toBe(true);
    act(() => result.current.handleToggleFacet('course'));
    expect(result.current.facets.find((f) => f.slug === 'course')!.expanded).toBe(false);
    act(() => result.current.handleFilterFacets('course', ' b '));
    expect(result.current.filteredFacets.find((f) => f.slug === 'course')!.terms).toEqual([
      { key: 'Course B', count: 1 },
    ]);
    expect(result.current.filteredFacets.find((f) => f.slug === 'type')!.terms).toHaveLength(2);
  });
});

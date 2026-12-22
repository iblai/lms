import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const state = vi.hoisted(() => ({
  query: { data: undefined as unknown, isLoading: false, isError: false },
  queryArgs: [] as unknown[],
  update: vi.fn(),
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetUserMetadataQuery: (...args: unknown[]) => {
    state.queryArgs = args;
    return state.query;
  },
  useUpdateUserMetadataMutation: () => [state.update],
}));

vi.mock('@/lib/config', () => ({
  config: { settings: { appName: () => 'skills' } },
}));

import {
  PRODUCT_TOUR_VERSION,
  readTourRecord,
  tourMetadataKey,
  useTourCompletion,
} from '../use-tour-completion';

const KEY = 'skills-product-tour';
const record = (status: string, version = PRODUCT_TOUR_VERSION) => ({
  status,
  version,
  completed_at: '2026-10-01T10:00:00.000Z',
});
const metadata = (publicMetadata: Record<string, unknown> | null) => ({
  username: 'alice',
  public_metadata: publicMetadata,
});

const COURSE_KEY = 'skills-course-tour';
const ADMIN_KEY = 'skills-admin-product-tour';
const ADMIN_COURSE_KEY = 'skills-admin-course-tour';

describe('tourMetadataKey', () => {
  it('is <appName>-<tour>-tour', () => {
    expect(tourMetadataKey('product')).toBe(KEY);
    expect(tourMetadataKey('course')).toBe(COURSE_KEY);
  });

  it('keeps the admin tours on records of their own', () => {
    expect(tourMetadataKey('product', 'user')).toBe(KEY);
    expect(tourMetadataKey('product', 'admin')).toBe(ADMIN_KEY);
    expect(tourMetadataKey('course', 'admin')).toBe(ADMIN_COURSE_KEY);
  });
});

describe('readTourRecord', () => {
  it('parses a record this code wrote', () => {
    expect(readTourRecord(record('finished'))).toEqual(record('finished'));
    expect(readTourRecord(record('skipped'))).toEqual(record('skipped'));
  });

  it('fills in defaults for a partial record', () => {
    expect(readTourRecord({ status: 'finished' })).toEqual({
      status: 'finished',
      version: 0,
      completed_at: '',
    });
  });

  it('ignores anything else', () => {
    for (const value of [undefined, null, 'finished', true, 1, {}, { status: 'maybe' }, []]) {
      expect(readTourRecord(value)).toBeNull();
    }
  });
});

describe('useTourCompletion', () => {
  beforeEach(() => {
    state.query = { data: undefined, isLoading: false, isError: false };
    state.queryArgs = [];
    state.update.mockReset().mockReturnValue({ unwrap: () => Promise.resolve({}) });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the metadata of the given user', () => {
    renderHook(() => useTourCompletion('alice', 'user'));
    expect(state.queryArgs).toEqual([{ params: { username: 'alice' } }, { skip: false }]);
  });

  it('skips the read without a username and has nothing to wait for', () => {
    state.query = { data: undefined, isLoading: true, isError: true };
    const { result } = renderHook(() => useTourCompletion(null, 'user'));
    expect(state.queryArgs[1]).toEqual({ skip: true });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(false);
    expect(result.current.completed.product).toBe(false);
  });

  it('is loading until the metadata arrives', () => {
    state.query = { data: undefined, isLoading: true, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));
    expect(result.current.isLoading).toBe(true);
    expect(result.current.completed.product).toBe(false);
  });

  it('reports metadata that could not be read', () => {
    state.query = { data: undefined, isLoading: false, isError: true };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));
    expect(result.current.isError).toBe(true);
    expect(result.current.completed.product).toBe(false);
  });

  it('is incomplete when the metadata has no record', () => {
    state.query = { data: metadata({ language: 'en' }), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));
    expect(result.current.completed.product).toBe(false);
  });

  it('is incomplete when public_metadata is missing or null', () => {
    state.query = { data: metadata(null), isLoading: false, isError: false };
    expect(
      renderHook(() => useTourCompletion('alice', 'user')).result.current.completed.product,
    ).toBe(false);
    state.query = { data: { username: 'alice' }, isLoading: false, isError: false };
    expect(
      renderHook(() => useTourCompletion('alice', 'user')).result.current.completed.product,
    ).toBe(false);
  });

  it.each(['finished', 'skipped'])('is complete when the stored record says %s', (status) => {
    state.query = { data: metadata({ [KEY]: record(status) }), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));
    expect(result.current.completed.product).toBe(true);
  });

  it('shows a reworked tour again: an older version does not count', () => {
    state.query = {
      data: metadata({ [KEY]: record('finished', PRODUCT_TOUR_VERSION - 1) }),
      isLoading: false,
      isError: false,
    };
    expect(
      renderHook(() => useTourCompletion('alice', 'user')).result.current.completed.product,
    ).toBe(false);
  });

  it('ignores values this code did not write', () => {
    state.query = { data: metadata({ [KEY]: 'finished' }), isLoading: false, isError: false };
    expect(
      renderHook(() => useTourCompletion('alice', 'user')).result.current.completed.product,
    ).toBe(false);
  });

  it('saves the outcome under the key and keeps the rest of public_metadata', async () => {
    state.query = {
      data: metadata({ language: 'en', social_links: [] }),
      isLoading: false,
      isError: false,
    };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));

    await act(() => result.current.markCompleted(['product'], 'finished'));

    expect(state.update).toHaveBeenCalledTimes(1);
    expect(state.update).toHaveBeenCalledWith({
      username: 'alice',
      public_metadata: {
        language: 'en',
        social_links: [],
        [KEY]: {
          status: 'finished',
          version: PRODUCT_TOUR_VERSION,
          completed_at: expect.any(String),
        },
      },
    });
    const saved = state.update.mock.calls[0][0].public_metadata[KEY];
    expect(() => new Date(saved.completed_at).toISOString()).not.toThrow();
    expect(result.current.completed.product).toBe(true);
  });

  it('saves a skip the same way, even when public_metadata was null', async () => {
    state.query = { data: metadata(null), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));

    await act(() => result.current.markCompleted(['product'], 'skipped'));

    expect(state.update).toHaveBeenCalledWith({
      username: 'alice',
      public_metadata: {
        [KEY]: {
          status: 'skipped',
          version: PRODUCT_TOUR_VERSION,
          completed_at: expect.any(String),
        },
      },
    });
  });

  it('keeps the tour closed for this session even if the save fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    state.update.mockReturnValue({ unwrap: () => Promise.reject(new Error('boom')) });
    state.query = { data: metadata({}), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));

    await act(() => result.current.markCompleted(['product'], 'finished'));

    expect(result.current.completed.product).toBe(true);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('[product-tour]'),
      expect.any(Error),
    );
  });

  it('does not call the endpoint without a username', async () => {
    const { result } = renderHook(() => useTourCompletion(null, 'user'));
    await act(() => result.current.markCompleted(['product'], 'finished'));
    expect(state.update).not.toHaveBeenCalled();
    expect(result.current.completed.product).toBe(true);
  });

  it('tracks the two tours separately', () => {
    state.query = {
      data: metadata({ [COURSE_KEY]: record('skipped') }),
      isLoading: false,
      isError: false,
    };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));
    expect(result.current.completed).toEqual({ product: false, course: true });
  });

  it('saves both tours in one write', async () => {
    state.query = { data: metadata({ language: 'en' }), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));

    await act(() => result.current.markCompleted(['product', 'course'], 'finished'));

    expect(state.update).toHaveBeenCalledTimes(1);
    expect(state.update.mock.calls[0][0].public_metadata).toEqual({
      language: 'en',
      [KEY]: expect.objectContaining({ status: 'finished' }),
      [COURSE_KEY]: expect.objectContaining({ status: 'finished' }),
    });
  });

  it('keeps an earlier tour when the second is saved before the metadata is read again', async () => {
    state.query = { data: metadata({ language: 'en' }), isLoading: false, isError: false };
    const { result } = renderHook(() => useTourCompletion('alice', 'user'));

    await act(() => result.current.markCompleted(['product'], 'skipped'));
    await act(() => result.current.markCompleted(['course'], 'finished'));

    expect(Object.keys(state.update.mock.calls[1][0].public_metadata).sort()).toEqual(
      ['language', KEY, COURSE_KEY].sort(),
    );
  });

  describe('admin tours', () => {
    it('are not hidden by having seen the user tours, nor the other way round', () => {
      state.query = {
        data: metadata({ [KEY]: record('finished'), [COURSE_KEY]: record('finished') }),
        isLoading: false,
        isError: false,
      };
      expect(
        renderHook(() => useTourCompletion('alice', 'admin')).result.current.completed,
      ).toEqual({ product: false, course: false });

      state.query = {
        data: metadata({ [ADMIN_KEY]: record('finished') }),
        isLoading: false,
        isError: false,
      };
      expect(
        renderHook(() => useTourCompletion('alice', 'admin')).result.current.completed,
      ).toEqual({ product: true, course: false });
      expect(renderHook(() => useTourCompletion('alice', 'user')).result.current.completed).toEqual(
        {
          product: false,
          course: false,
        },
      );
    });

    it('save under their own keys and keep the user tour records', async () => {
      state.query = {
        data: metadata({ [KEY]: record('skipped') }),
        isLoading: false,
        isError: false,
      };
      const { result } = renderHook(() => useTourCompletion('alice', 'admin'));

      await act(() => result.current.markCompleted(['product', 'course'], 'finished'));

      expect(state.update.mock.calls[0][0].public_metadata).toEqual({
        [KEY]: record('skipped'),
        [ADMIN_KEY]: expect.objectContaining({ status: 'finished' }),
        [ADMIN_COURSE_KEY]: expect.objectContaining({ status: 'finished' }),
      });
    });
  });
});

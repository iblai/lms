import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

const mockBaseQuery = vi.hoisted(() => vi.fn());
vi.mock('@/lib/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/utils')>()),
  iblStatusFetchBaseQuery: mockBaseQuery,
}));

import { deletedCoursesSlice, selectDeletedCourseKeys } from '@/features/deleted-courses';
import { SERVICES } from '@/lib/constants';
import { StudioSlice } from '../studio';

const COURSE = 'course-v1:org+A+1';
const NO_RESPONSE = /Studio did not respond/;

const makeStore = () =>
  configureStore({
    reducer: {
      [StudioSlice.reducerPath]: StudioSlice.reducer,
      [deletedCoursesSlice.reducerPath]: deletedCoursesSlice.reducer,
    },
    middleware: (getDefault) => getDefault().concat(StudioSlice.middleware),
  });

describe('deleteStudioCourse', () => {
  let store: ReturnType<typeof makeStore>;
  const run = () =>
    store.dispatch(
      StudioSlice.endpoints.deleteStudioCourse.initiate({ courseKey: COURSE }),
    ) as Promise<any>;
  const deletedKeys = () => selectDeletedCourseKeys(store.getState() as any);

  beforeEach(() => {
    mockBaseQuery.mockReset();
    store = makeStore();
  });

  it("posts the course key through DM's Studio proxy and records the deletion", async () => {
    mockBaseQuery.mockResolvedValue({ data: { message: 'deleted' } });
    expect((await run()).data).toEqual({ message: 'deleted' });
    expect(mockBaseQuery).toHaveBeenCalledTimes(1);
    expect(mockBaseQuery.mock.calls[0][0]).toEqual({
      url: '/api/ibl/manage/course/delete/',
      method: 'POST',
      body: { course_key: COURSE },
      service: SERVICES.STUDIO,
    });
    expect(deletedKeys()).toEqual([COURSE]);
  });

  it('accepts a success without a body', async () => {
    mockBaseQuery.mockResolvedValue({ data: null });
    expect((await run()).data).toEqual({});
    expect(deletedKeys()).toEqual([COURSE]);
  });

  it.each([
    [400, { error: 'Invalid course key supplied' }, 'Invalid course key supplied'],
    [403, { detail: 'Organization not on this platform: x' }, /^Organization not on this platform/],
    [404, { error: 'Course key does not exist' }, 'Course key does not exist'],
    [500, { error: 'Failed to retrieve course' }, 'Failed to retrieve course'],
    [500, undefined, 'Course delete failed (500)'],
    [502, { detail: 'edX is unreachable.' }, NO_RESPONSE],
    [504, undefined, NO_RESPONSE],
    ['FETCH_ERROR', undefined, NO_RESPONSE],
    ['PARSING_ERROR', '<html>', NO_RESPONSE],
  ])('reports a %s and keeps the course listed', async (status, data, message) => {
    mockBaseQuery.mockResolvedValue({ error: { status, data } });
    const { error } = await run();
    if (typeof message === 'string') expect(error.data).toBe(message);
    else expect(error.data).toMatch(message);
    expect(deletedKeys()).toEqual([]);
  });
});

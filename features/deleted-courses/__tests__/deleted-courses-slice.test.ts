import { describe, it, expect } from 'vitest';
import { courseDeleted, deletedCoursesSlice, selectDeletedCourseKeys } from '..';

describe('deletedCoursesSlice', () => {
  it('remembers each deleted course once', () => {
    let state = deletedCoursesSlice.reducer(undefined, courseDeleted('course-v1:org+A+1'));
    state = deletedCoursesSlice.reducer(state, courseDeleted('course-v1:org+A+1'));
    state = deletedCoursesSlice.reducer(state, courseDeleted('course-v1:org+B+1'));
    expect(selectDeletedCourseKeys({ deletedCourses: state } as any)).toEqual([
      'course-v1:org+A+1',
      'course-v1:org+B+1',
    ]);
  });
});

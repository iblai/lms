import { RootState } from '@/lib/store';
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type DeletedCoursesState = {
  courseKeys: string[];
};

// The catalog search drops a deleted course only once it is re-indexed, so a
// refetch would bring it back; lists filter on these keys until a reload.
const initialState: DeletedCoursesState = {
  courseKeys: [],
};

const deletedCoursesSlice = createSlice({
  name: 'deletedCourses',
  initialState,
  reducers: {
    courseDeleted: (state, action: PayloadAction<string>) => {
      if (!state.courseKeys.includes(action.payload)) state.courseKeys.push(action.payload);
    },
  },
});

export const { courseDeleted } = deletedCoursesSlice.actions;

export default deletedCoursesSlice;

export const selectDeletedCourseKeys = (state: RootState) => state.deletedCourses.courseKeys;

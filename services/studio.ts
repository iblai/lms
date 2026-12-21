import { createApi } from '@reduxjs/toolkit/query/react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { courseDeleted } from '@/features/deleted-courses';
import { iblFetchBaseQuery, iblStatusFetchBaseQuery } from '@/lib/utils';
import { SERVICES } from '@/lib/constants';
import { getUserName } from '@/utils/helpers';

export interface StudioCourseSummary {
  course_key: string;
  display_name: string;
  org: string;
  number: string;
  run: string;
  archived: boolean;
}

export interface StudioCourseSettings {
  formData: Record<string, any>;
  formChoices: Record<string, { value: string; label: string }[]>;
}

/** A program as Studio's program manager stores it; saving sends it back whole. */
export interface StudioProgram {
  program_id: string;
  name: string;
  org: string;
  program_key: string;
  course_list: string[];
  [field: string]: unknown;
}

const courseDeleteErrorMessage = ({ status, data }: FetchBaseQueryError) => {
  // DM's proxy stops waiting for Studio after 20 seconds and answers 502, while
  // the delete may still be running.
  if (typeof status !== 'number' || status === 502 || status === 504) {
    return 'Studio did not respond. Reload to check whether the course is still there before trying again.';
  }
  const { error, detail } = (data ?? {}) as { error?: unknown; detail?: unknown };
  const message = error || detail;
  return typeof message === 'string' ? message : `Course delete failed (${status})`;
};

// Define a service using a base URL and expected endpoints
export const StudioSlice = createApi({
  reducerPath: 'StudioSlice',
  baseQuery: iblFetchBaseQuery,
  tagTypes: ['studio-courses', 'studio-course-settings', 'studio-program'],
  endpoints: (builder) => ({
    // Studio's own course list: every course the caller can author, across
    // orgs, and unlike the search index it lists a course the moment it exists.
    getStudioCourses: builder.query<StudioCourseSummary[], void>({
      query: () => ({
        url: '/api/contentstore/v1/home/courses',
        service: SERVICES.STUDIO,
      }),
      transformResponse: (response: {
        courses?: Omit<StudioCourseSummary, 'archived'>[];
        archived_courses?: Omit<StudioCourseSummary, 'archived'>[];
      }) => [
        ...(response.courses ?? []).map((course) => ({ ...course, archived: false })),
        ...(response.archived_courses ?? []).map((course) => ({ ...course, archived: true })),
      ],
      providesTags: ['studio-courses'],
    }),
    // The plugin's combined settings view (edX course details + DM catalog
    // metadata), one of the `api/ibl` paths DM's Studio proxy opens.
    getStudioCourseSettings: builder.query<StudioCourseSettings, { courseKey: string }>({
      query: ({ courseKey }) => ({
        url: `/api/ibl/v1/course_settings/?course_key=${encodeURIComponent(courseKey)}`,
        service: SERVICES.STUDIO,
      }),
      providesTags: (_result, _error, { courseKey }) => [
        { type: 'studio-course-settings', id: courseKey },
      ],
    }),
    // The endpoint replaces the settings wholesale: send the full `formData`
    // back with the edits applied, never a partial payload.
    updateStudioCourseSettings: builder.mutation<
      Record<string, any>,
      { courseKey: string; settings: Record<string, any> }
    >({
      query: ({ courseKey, settings }) => ({
        url: '/api/ibl/v1/course_settings/',
        method: 'POST',
        body: { ...settings, course_key: courseKey },
        service: SERVICES.STUDIO,
      }),
      invalidatesTags: (_result, _error, { courseKey }) => [
        { type: 'studio-course-settings', id: courseKey },
        'studio-courses',
      ],
    }),
    // One of the `api/ibl` paths DM's Studio proxy has to open; until it does,
    // the proxy answers 403 and nothing is deleted.
    deleteStudioCourse: builder.mutation<{ message?: string }, { courseKey: string }>({
      queryFn: async ({ courseKey }, api) => {
        const { data, error } = await iblStatusFetchBaseQuery(
          {
            url: '/api/ibl/manage/course/delete/',
            method: 'POST',
            body: { course_key: courseKey },
            service: SERVICES.STUDIO,
          },
          api,
          {},
        );
        if (error) {
          return {
            error: { status: 'CUSTOM_ERROR', error: '', data: courseDeleteErrorMessage(error) },
          };
        }
        return { data: (data as { message?: string } | null) ?? {} };
      },
      onQueryStarted: async ({ courseKey }, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
          dispatch(courseDeleted(courseKey));
        } catch {
          // The caller reports the failure; the course stays listed.
        }
      },
      invalidatesTags: (_result, error) => (error ? [] : ['studio-courses']),
    }),
    createStudioProgram: builder.mutation<
      Record<string, any>,
      { org: string; programId: string; name: string }
    >({
      query: ({ org, programId, name }) => ({
        url: '/api/ibl/manage/program/',
        method: 'POST',
        body: { org, program_id: programId, name, course_list: [] },
        service: SERVICES.STUDIO,
      }),
    }),
    getStudioProgram: builder.query<StudioProgram, { programId: string; org: string }>({
      query: ({ programId, org }) => ({
        url: `/api/ibl/manage/program/?program_id=${encodeURIComponent(programId)}&org=${encodeURIComponent(org)}`,
        service: SERVICES.STUDIO,
      }),
      providesTags: (_result, _error, { programId, org }) => [
        { type: 'studio-program', id: `${org}+${programId}` },
      ],
    }),
    // The endpoint replaces the program wholesale, so every field read from
    // `getStudioProgram` goes back with the edited course list.
    updateStudioProgram: builder.mutation<StudioProgram, StudioProgram>({
      query: (program) => ({
        url: '/api/ibl/manage/program/',
        method: 'POST',
        body: program,
        service: SERVICES.STUDIO,
      }),
      invalidatesTags: (_result, _error, { program_id, org }) => [
        { type: 'studio-program', id: `${org}+${program_id}` },
      ],
    }),
    getCoursesAdvancedSettings: builder.query<Record<string, any>, { course_id: string }>({
      query: ({ course_id }) => ({
        url: `/api/contentstore/v0/advanced_settings/${course_id}?fetch_all=0`,
        service: SERVICES.STUDIO,
      }),
    }),
    updateCoursesAdvancedSettings: builder.mutation<
      Record<string, any>,
      { course_id: string; advanced_settings: Record<string, any> }
    >({
      query: ({ course_id, advanced_settings }) => ({
        url: `/api/contentstore/v0/advanced_settings/${course_id}`,
        method: 'PATCH',
        body: advanced_settings,
        service: SERVICES.STUDIO,
      }),
    }),
    // DM serves the program metadata the Studio plugin returned as `formData`;
    // it is re-wrapped so the program page keeps reading `formData`. The
    // plugin's `formChoices` are not exposed to platform admins by DM yet and
    // the page does not use them.
    getProgramMetadata: builder.query<Record<string, any>, { programId: string; org: string }>({
      query: ({ programId, org }) => ({
        url: `/api/catalog/metadata/program/?program_id=${encodeURIComponent(programId)}&org=${encodeURIComponent(
          org,
        )}&username=${encodeURIComponent(getUserName() ?? '')}`,
        service: SERVICES.DM,
      }),
      transformResponse: (metadata: Record<string, any>, _meta, { programId, org }) => ({
        formData: { ...metadata, program_id: programId, org },
      }),
    }),
    // TODO(iblai-platform#2707 row 10 / B4): the DM write
    // (`POST /api/catalog/metadata/program/`) is DM-admin only, so platform
    // admins keep saving through the Studio plugin until DM allows them.
    updateProgramMetadata: builder.mutation<
      Record<string, any>,
      { programId: string; org: string; settings: Record<string, any> }
    >({
      query: ({ programId, org, settings }) => ({
        url: `/api/ibl/catalog/metadata/program/settings/?program_id=${programId}&org=${org}`,
        method: 'POST',
        body: {
          program_id: programId,
          org: org,
          ...settings,
        },
        service: SERVICES.STUDIO,
      }),
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const {
  useGetStudioCoursesQuery,
  useGetStudioCourseSettingsQuery,
  useUpdateStudioCourseSettingsMutation,
  useDeleteStudioCourseMutation,
  useCreateStudioProgramMutation,
  useGetStudioProgramQuery,
  useUpdateStudioProgramMutation,
  useGetCoursesAdvancedSettingsQuery,
  useLazyGetCoursesAdvancedSettingsQuery,
  useUpdateCoursesAdvancedSettingsMutation,
  useGetProgramMetadataQuery,
  useLazyGetProgramMetadataQuery,
  useUpdateProgramMetadataMutation,
} = StudioSlice;

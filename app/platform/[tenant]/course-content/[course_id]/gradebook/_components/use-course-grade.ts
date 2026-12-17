import { useGetGradebookQuery } from '@/services/instructor';

/** The user's overall grade in the course (0–1), from edX. */
export function useCourseGrade(courseId: string, username: string) {
  const { data } = useGetGradebookQuery({
    courseId,
    userContains: username,
    includeCourseTeam: true,
    pageSize: 100,
  });
  // `userContains` also matches other users' names and emails.
  return data?.results.find((row) => row.username === username)?.percent;
}

import { useMemo } from 'react';
import { getAssessmentUnits, useGetLearnerCourseOutlineQuery } from '@iblai/iblai-js/data-layer';
import type { CourseAssessmentUnit } from '@iblai/iblai-js/data-layer';
import { useGetGradebookQuery } from '@/services/instructor';
import { getUserName } from '@/utils/helpers';

/** Units by section, in course order. Units of different sections often share a name. */
export function groupBySection(units: CourseAssessmentUnit[]) {
  const sections = new Map<string, { id: string; name: string; units: CourseAssessmentUnit[] }>();
  for (const unit of units) {
    const section = sections.get(unit.sectionId);
    if (section) section.units.push(unit);
    else
      sections.set(unit.sectionId, { id: unit.sectionId, name: unit.sectionName, units: [unit] });
  }
  return [...sections.values()];
}

/**
 * The course's agent-graded units. The outline is only served for an enrolled
 * user, and staff often are not, so it falls back to that of any learner.
 */
export function useAssessmentUnits(courseId: string, tenantKey: string) {
  const scope = { course_id: courseId, platform_key: tenantKey };
  const own = useGetLearnerCourseOutlineQuery({ username: getUserName() ?? '', ...scope });
  const { data: gradebook, isError: gradebookFailed } = useGetGradebookQuery(
    { courseId, pageSize: 1 },
    { skip: !own.isError },
  );
  const learner = gradebook?.results[0]?.username;
  const borrowed = useGetLearnerCourseOutlineQuery(
    { username: learner ?? '', ...scope },
    { skip: !own.isError || !learner },
  );

  const outline = own.data ?? borrowed.data;
  const units = useMemo(() => (outline ? getAssessmentUnits(outline) : []), [outline]);
  const noLearners = gradebook?.results.length === 0;

  return {
    units,
    isLoading: !outline && !borrowed.isError && !gradebookFailed && !noLearners,
  };
}

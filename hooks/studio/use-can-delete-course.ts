'use client';

import { useCallback } from 'react';
import { useGetUserRolesQuery } from '@iblai/iblai-js/data-layer';
import { useLearnerMode } from '@/hooks/use-learner-mode';
import { getUserName } from '@/utils/helpers';
import { courseOrg } from '@/utils/studio';
import { useCurrentTenant } from '@/utils/localstorage';

/**
 * Who Studio lets delete a course: edX global staff, or an instructor of the
 * course's organization. DM gives a platform's admins that org role in edX, so
 * `is_admin` stands for it. DM's proxy refuses courses outside the current
 * tenant's organization, for staff too.
 */
export function useCanDeleteCourse() {
  const { isInstructorMode } = useLearnerMode();
  const { currentTenant } = useCurrentTenant();
  const username = getUserName() ?? '';
  const isAdmin = !!currentTenant?.is_admin;
  const { data: roles } = useGetUserRolesQuery({ username }, { skip: !username || isAdmin });
  const isGlobalStaff = !!roles?.some(({ role }) => role === 'staff');
  const tenantOrg = currentTenant?.org;

  return useCallback(
    (courseKey: string) => {
      const org = courseOrg(courseKey);
      return isInstructorMode && !!org && org === tenantOrg && (isAdmin || isGlobalStaff);
    },
    [isInstructorMode, tenantOrg, isAdmin, isGlobalStaff],
  );
}

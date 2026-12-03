import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { useLearnerMode } from '@/hooks/use-learner-mode';

/**
 * Who may manage certificates: platform and department admins, and only
 * while they are in the admin (instructor) view. `isResolved` is false until
 * the membership check has answered, so callers can hold a redirect.
 */
export function useCertificatesAdminAccess(tenant: string) {
  const { data, isSuccess, isError } = useGetDepartmentMemberCheckQuery(
    { platform_key: tenant },
    { skip: !tenant },
  );
  const { isInstructorMode } = useLearnerMode();
  const isAdmin = data?.is_platform_admin === true || data?.is_department_admin === true;
  return {
    canManage: isInstructorMode && isAdmin,
    isResolved: isSuccess || isError,
  };
}

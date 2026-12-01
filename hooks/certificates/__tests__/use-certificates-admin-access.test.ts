import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const memberCheck = vi.hoisted(() => vi.fn());
const learnerMode = vi.hoisted(() => ({ isInstructorMode: true }));
vi.mock('@/services/core', () => ({
  useGetDepartmentMemberCheckQuery: (...args: any[]) => memberCheck(...args),
}));
vi.mock('@/hooks/use-learner-mode', () => ({ useLearnerMode: () => learnerMode }));

import { useCertificatesAdminAccess } from '../use-certificates-admin-access';

describe('useCertificatesAdminAccess', () => {
  beforeEach(() => {
    memberCheck.mockReset();
    learnerMode.isInstructorMode = true;
  });

  it('is unresolved and denied while the membership check is pending', () => {
    memberCheck.mockReturnValue({ data: undefined, isSuccess: false, isError: false });
    const { result } = renderHook(() => useCertificatesAdminAccess('acme'));
    expect(result.current).toEqual({ canManage: false, isResolved: false });
    expect(memberCheck).toHaveBeenCalledWith({ platform_key: 'acme' }, { skip: false });
  });

  it('lets platform admins and department admins in', () => {
    memberCheck.mockReturnValue({ data: { is_platform_admin: true }, isSuccess: true });
    expect(renderHook(() => useCertificatesAdminAccess('acme')).result.current).toEqual({
      canManage: true,
      isResolved: true,
    });
    memberCheck.mockReturnValue({ data: { is_department_admin: true }, isSuccess: true });
    expect(renderHook(() => useCertificatesAdminAccess('acme')).result.current.canManage).toBe(
      true,
    );
  });

  it('denies learners, admins previewing the learner view, and a failed check', () => {
    memberCheck.mockReturnValue({ data: { is_platform_admin: false }, isSuccess: true });
    expect(renderHook(() => useCertificatesAdminAccess('acme')).result.current).toEqual({
      canManage: false,
      isResolved: true,
    });

    memberCheck.mockReturnValue({ data: { is_platform_admin: true }, isSuccess: true });
    learnerMode.isInstructorMode = false;
    expect(renderHook(() => useCertificatesAdminAccess('acme')).result.current.canManage).toBe(
      false,
    );

    learnerMode.isInstructorMode = true;
    memberCheck.mockReturnValue({ data: undefined, isSuccess: false, isError: true });
    expect(renderHook(() => useCertificatesAdminAccess('acme')).result.current).toEqual({
      canManage: false,
      isResolved: true,
    });
  });

  it('skips the check without a tenant', () => {
    memberCheck.mockReturnValue({ data: undefined, isSuccess: false, isError: false });
    renderHook(() => useCertificatesAdminAccess(''));
    expect(memberCheck).toHaveBeenCalledWith({ platform_key: '' }, { skip: true });
  });
});

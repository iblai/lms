import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const state = vi.hoisted(() => ({
  isInstructorMode: true,
  currentTenant: null as any,
  username: 'ada' as string | null,
  roles: undefined as any,
}));
const mockUseGetUserRolesQuery = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/data-layer', () => ({ useGetUserRolesQuery: mockUseGetUserRolesQuery }));
vi.mock('@/hooks/use-learner-mode', () => ({
  useLearnerMode: () => ({ isInstructorMode: state.isInstructorMode }),
}));
vi.mock('@/utils/helpers', () => ({ getUserName: () => state.username }));
vi.mock('@/utils/localstorage', () => ({
  useCurrentTenant: () => ({ currentTenant: state.currentTenant }),
}));

import { useCanDeleteCourse } from '../use-can-delete-course';

const COURSE = 'course-v1:acme-org+CS101+2026';
const canDelete = (courseKey = COURSE) =>
  renderHook(() => useCanDeleteCourse()).result.current(courseKey);

describe('useCanDeleteCourse', () => {
  beforeEach(() => {
    mockUseGetUserRolesQuery.mockReset();
    mockUseGetUserRolesQuery.mockImplementation((_args, { skip }) => ({
      data: skip ? undefined : state.roles,
    }));
    state.isInstructorMode = true;
    state.currentTenant = { key: 'acme', org: 'acme-org', is_admin: true };
    state.username = 'ada';
    state.roles = undefined;
  });

  it("allows an admin of the course's organization without looking up edX roles", () => {
    expect(canDelete()).toBe(true);
    expect(mockUseGetUserRolesQuery).toHaveBeenLastCalledWith({ username: 'ada' }, { skip: true });
  });

  it('refuses members who are not admins, whatever course role they hold', () => {
    state.currentTenant.is_admin = false;
    expect(canDelete()).toBe(false);
    state.roles = [{ role: 'course-staff', org: 'acme-org', course: COURSE }];
    expect(canDelete()).toBe(false);
  });

  it('allows edX global staff who are not admins', () => {
    state.currentTenant.is_admin = false;
    state.roles = [{ role: 'staff', org: '', course: '' }];
    expect(canDelete()).toBe(true);
  });

  it("refuses everyone outside the current tenant's organization", () => {
    expect(canDelete('course-v1:other+CS101+2026')).toBe(false);
    state.currentTenant.is_admin = false;
    state.roles = [{ role: 'staff', org: '', course: '' }];
    expect(canDelete('course-v1:other+CS101+2026')).toBe(false);
    state.currentTenant = null;
    expect(canDelete()).toBe(false);
  });

  it('refuses everyone in learner mode, and anything that is not a course key', () => {
    expect(canDelete('program-v1:acme-org+P1')).toBe(false);
    state.isInstructorMode = false;
    expect(canDelete()).toBe(false);
  });

  it('looks up no roles without a username', () => {
    state.currentTenant.is_admin = false;
    state.username = null;
    expect(canDelete()).toBe(false);
    expect(mockUseGetUserRolesQuery).toHaveBeenLastCalledWith({ username: '' }, { skip: true });
  });
});

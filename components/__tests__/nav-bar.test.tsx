import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockPathname = '/platform/test-tenant/home';
let mockSearchParams = new URLSearchParams();

const mockLearnerMode = vi.hoisted(() => ({ isInstructorMode: true, toggleLearnerMode: vi.fn() }));
vi.mock('@/hooks/use-learner-mode', () => ({ useLearnerMode: () => mockLearnerMode }));

vi.mock('next/navigation', () => ({
  useParams: () => ({ tenant: 'test-tenant' }),
  useRouter: vi.fn(() => ({ push: mockPush, replace: mockReplace })),
  usePathname: vi.fn(() => mockPathname),
  useSearchParams: vi.fn(() => mockSearchParams),
}));

const mockIsAdmin = vi.hoisted(() => ({ current: false }));
const mockCurrentTenant = vi.hoisted(() => ({
  current: { key: 'test-tenant', show_paywall: true } as {
    key: string;
    show_paywall?: boolean;
  } | null,
}));
const mockOnTrial = vi.hoisted(() => ({ current: false }));
vi.mock('@/utils/localstorage', () => ({
  useIsAdmin: () => mockIsAdmin.current,
  useCurrentTenant: () => ({ currentTenant: mockCurrentTenant.current }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Controls the CourseTitle tablet/desktop check (react-responsive).
const mockIsTabletUp = vi.hoisted(() => ({ current: true }));
vi.mock('react-responsive', () => ({
  useMediaQuery: vi.fn(() => mockIsTabletUp.current),
}));

vi.mock('@/utils/helpers', () => ({
  getTenant: vi.fn(() => 'test-tenant'),
  getUserName: vi.fn(() => 'test-user'),
  getUserEmail: vi.fn(() => 'test-user@example.com'),
  parseMarkdownLinks: vi.fn(() => []),
  redirectToAuthSpa: vi.fn(),
  redirectToAuthSpaJoinTenant: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    settings: {
      hideDiscoverTab: vi.fn(() => false),
      aiAnalyticsHeaderMenuEnabled: vi.fn(() => true),
      studioHeaderMenuEnabled: vi.fn(() => true),
      additionalLeftHeaderMenuItems: vi.fn(() => ''),
      additionalRightHeaderMenuItems: vi.fn(() => ''),
      mainPlatformKey: vi.fn(() => 'main'),
      stripeEnabled: vi.fn(() => true),
    },
    urls: {
      studioUrl: vi.fn(() => 'https://studio.example.com'),
    },
  },
}));

vi.mock('@/services/core', () => ({
  useGetDepartmentMemberCheckQuery: vi.fn(() => ({
    data: { is_platform_admin: false, is_department_admin: false },
  })),
}));

// Course metadata by course key — the navbar resolves the course title
// through useCourseMetadata (cached metadata endpoint), not the
// enrollments list. `display_name` wins over `title` when both are present.
const mockCourseMetadata: Record<string, { display_name?: string; title?: string }> = {
  'course-v1:main+AAA+2026': { display_name: 'Course Alpha', title: 'Alpha (title)' },
  'course-v1:main+BBB+2026': { display_name: 'Course Beta' },
  // Older metadata shape: only `title`.
  'course-v1:main+CCC+2026': { title: 'Course Gamma' },
};

const mockHandleFetchCourseMetaData = vi.fn(
  async (courseKey: string) => mockCourseMetadata[courseKey] ?? {},
);

vi.mock('@/hooks/courses/use-course-metadata', () => ({
  useCourseMetadata: vi.fn(() => ({
    handleFetchCourseMetaData: mockHandleFetchCourseMetaData,
  })),
}));

const mockEnrolledPrograms = [
  { program_id: 'program-alpha', name: 'Program Alpha', active: true },
  { program_id: 'program-beta', name: 'Program Beta', active: true },
];

const mockCatalogPathways = [
  { pathway_uuid: 'uuid-alpha', name: 'Pathway Alpha' },
  { pathway_uuid: 'uuid-beta', name: 'Pathway Beta' },
];

vi.mock('@/services/catalog', () => ({
  useGetUserEnrolledProgramsQuery: vi.fn(() => ({
    data: mockEnrolledPrograms,
    isLoading: false,
  })),
  useGetUserCatalogPathwaysQuery: vi.fn(() => ({
    data: mockCatalogPathways,
    isLoading: false,
  })),
}));

const mockProgramSearch = vi.fn((_args: unknown, _options?: { skip?: boolean }) => ({
  data: undefined as unknown,
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetPersonnalizedSearchQuery: (args: unknown, options?: { skip?: boolean }) =>
    mockProgramSearch(args, options),
}));

const mockGetCredential = vi.hoisted(() => vi.fn((..._args: any[]): any => ({ data: undefined })));
const mockGetPublicCertificate = vi.hoisted(() =>
  vi.fn((..._args: any[]): any => ({ data: undefined })),
);
vi.mock('@/services/credentials', () => ({
  useGetCredentialQuery: (...args: any[]) => mockGetCredential(...args),
  useGetPublicCertificateQuery: (...args: any[]) => mockGetPublicCertificate(...args),
}));

vi.mock('../header/profile/user-profile-button', () => ({
  UserProfileButton: () => <div data-testid="user-profile-button">Profile</div>,
}));

// Faithful placement stub of the SDK shell: renders the slots and exposes
// the config surfaces (search form, notifications marker, anonymous
// buttons) so the tests verify what the WRAPPER feeds the SDK.
vi.mock('@iblai/iblai-js/web-containers', () => ({
  PlatformNavbar: ({
    left,
    modeSwitcher,
    search,
    creditBalance,
    notifications,
    profile,
    visibleToLoggedInUsersOnly,
    onLoginClick,
  }: any) => (
    <nav data-testid="platform-navbar">
      <div data-testid="left-slot">{left}</div>
      <div data-testid="mode-switcher-slot">{modeSwitcher}</div>
      {creditBalance && (
        <div
          data-testid="credit-balance-config"
          data-tenant={creditBalance.tenantKey}
          data-paywall={String(creditBalance.currentTenant?.show_paywall)}
          data-stripe={String(creditBalance.stripeEnabled)}
          data-live-admin={String(creditBalance.isLiveAdmin)}
          data-trial={String(creditBalance.userOnFreeTrial)}
          data-main={creditBalance.mainPlatformKey}
          data-email={creditBalance.currentUserEmail}
          data-user={creditBalance.username}
        />
      )}
      {search && (
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const input = (e.currentTarget as HTMLFormElement).elements.namedItem(
              'q',
            ) as HTMLInputElement;
            search.onSubmit(input.value.trim());
          }}
        >
          <input name="q" placeholder="Search" />
        </form>
      )}
      {notifications && visibleToLoggedInUsersOnly && (
        <div
          data-testid="notification-dropdown"
          data-org={notifications.org}
          data-user={notifications.userId}
          data-is-admin={String(notifications.isAdmin)}
        />
      )}
      {visibleToLoggedInUsersOnly && profile}
      {!visibleToLoggedInUsersOnly && onLoginClick && (
        <div>
          <button onClick={onLoginClick}>Log In</button>
          <button onClick={onLoginClick}>Sign Up</button>
        </div>
      )}
    </nav>
  ),
  // Real readers: the switch's state depends on what these say about the
  // tenant's metadata (an admin defaults to the member flow when one exists).
  readUserOnboardingForm: (metadata: Record<string, any> | undefined) => {
    const form = metadata?.user_onboarding_form;
    return {
      enabled: form?.enabled === true,
      sections: form?.sections ?? [],
      agent: form?.agent ?? null,
    };
  },
  hasOnboardingContent: (form: Record<string, any>) =>
    (form.sections ?? []).some((section: any) => (section.fields?.length ?? 0) > 0) || !!form.agent,
}));

const mockToggleSidebar = vi.fn();
vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  useSidebar: () => ({ toggleSidebar: mockToggleSidebar }),
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  isLoggedIn: vi.fn(() => true),
  useTenantMetadata: vi.fn(() => ({ metadata: {}, isLoading: false, isError: false })),
  useUserIsOnTrial: () => mockOnTrial.current,
}));

import { NavBar } from '../nav-bar';
import { isLoggedIn, useTenantMetadata } from '@iblai/iblai-js/web-utils';
import { config } from '@/lib/config';
import { parseMarkdownLinks } from '@/utils/helpers';
import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { NAVBAR_COURSE_CONTROLS_ID } from '@/constants/global';

describe('NavBar', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockProgramSearch.mockReturnValue({ data: undefined });
    mockPathname = '/platform/test-tenant/home';
    mockSearchParams = new URLSearchParams();
    mockIsAdmin.current = false;
    mockIsTabletUp.current = true;
    mockLearnerMode.isInstructorMode = true;
    const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
    vi.mocked(isLoggedIn).mockReturnValue(true);
    vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
      data: { is_platform_admin: false, is_department_admin: false },
    } as any);
    vi.mocked(config.settings.hideDiscoverTab).mockReturnValue(false);
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: {},
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(parseMarkdownLinks).mockReturnValue([]);
    // Re-pin after clearAllMocks so per-test overrides (e.g. the
    // never-resolving promise) don't leak into later tests.
    mockHandleFetchCourseMetaData.mockImplementation(
      async (courseKey: string) => mockCourseMetadata[courseKey] ?? {},
    );
  });

  it('renders the banner landmark around the SDK shell', () => {
    render(<NavBar />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByTestId('platform-navbar')).toBeInTheDocument();
  });

  it('does not render the old page links (navigation lives in the sidebar)', () => {
    render(<NavBar />);
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
    expect(screen.queryByText('Recommended')).not.toBeInTheDocument();
    expect(screen.queryByText('Discover')).not.toBeInTheDocument();
  });

  it('toggles the sidebar from the mobile hamburger', () => {
    render(<NavBar />);
    fireEvent.click(screen.getByLabelText('Open sidebar'));
    expect(mockToggleSidebar).toHaveBeenCalled();
  });

  it('hides the hamburger when logged out', async () => {
    const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
    vi.mocked(isLoggedIn).mockReturnValue(false);
    render(<NavBar />);
    expect(screen.queryByLabelText('Open sidebar')).not.toBeInTheDocument();
  });

  it('renders user profile button and notification config when logged in', () => {
    render(<NavBar />);
    expect(screen.getByTestId('user-profile-button')).toBeInTheDocument();
    const bell = screen.getByTestId('notification-dropdown');
    expect(bell).toHaveAttribute('data-org', 'test-tenant');
    expect(bell).toHaveAttribute('data-user', 'test-user');
  });

  it('marks the profile wrapper as the product-tour target', () => {
    render(<NavBar />);
    expect(screen.getByTestId('user-profile-button').parentElement).toHaveAttribute(
      'data-tour',
      'profile',
    );
  });

  describe('search', () => {
    it('redirects to the discover page with the query', () => {
      render(<NavBar />);
      const input = screen.getByPlaceholderText('Search');
      fireEvent.change(input, { target: { value: 'machine learning' } });
      fireEvent.submit(input.closest('form')!);
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/discover?q=machine%20learning');
    });

    it('updates the query in place when already on discover', () => {
      mockPathname = '/platform/test-tenant/discover';
      window.history.replaceState(null, '', '/platform/test-tenant/discover');
      render(<NavBar />);
      const input = screen.getByPlaceholderText('Search');
      fireEvent.change(input, { target: { value: 'data' } });
      fireEvent.submit(input.closest('form')!);
      expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('/discover?q=data'));
    });

    it('hides the search bar when hideDiscoverTab is true', () => {
      vi.mocked(config.settings.hideDiscoverTab).mockReturnValue(true);
      render(<NavBar />);
      expect(screen.queryByPlaceholderText('Search')).not.toBeInTheDocument();
    });

    it('hides the search bar when enable_discover_page is false', () => {
      vi.mocked(useTenantMetadata).mockReturnValue({
        metadata: { enable_discover_page: false },
        isLoading: false,
        isError: false,
      } as any);
      render(<NavBar />);
      expect(screen.queryByPlaceholderText('Search')).not.toBeInTheDocument();
    });

    it('shows the search bar when enable_discover_page is null (truthy default)', () => {
      vi.mocked(useTenantMetadata).mockReturnValue({
        metadata: { enable_discover_page: null },
        isLoading: false,
        isError: false,
      } as any);
      render(<NavBar />);
      expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    });
  });

  describe('right links', () => {
    it('does not render Studio or AI Analytics (they live in the sidebar)', async () => {
      const { useGetDepartmentMemberCheckQuery } = await import('@/services/core');
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: true },
      } as any);
      render(<NavBar />);
      expect(screen.queryByText('Studio')).not.toBeInTheDocument();
      expect(screen.queryByText('AI Analytics')).not.toBeInTheDocument();
    });

    it('renders tenant-configured right header links', async () => {
      const { parseMarkdownLinks } = await import('@/utils/helpers');
      vi.mocked(parseMarkdownLinks).mockReturnValue([
        { label: 'Docs', link: 'https://docs.example.com' },
      ] as any);
      render(<NavBar />);
      expect(screen.getAllByText('Docs').length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('learner mode switch', () => {
    const setPlatformAdmin = (isPlatformAdmin: boolean) =>
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: isPlatformAdmin, is_department_admin: false },
      } as any);

    it('is offered to platform admins in the mode-switcher slot, labelled on both sides', () => {
      setPlatformAdmin(true);
      render(<NavBar />);
      const toggle = screen.getByTestId('learner-mode-toggle');
      expect(screen.getByTestId('mode-switcher-slot')).toContainElement(toggle);
      expect(screen.getByText('User')).toBeInTheDocument();
      expect(screen.getByText('Admin')).toBeInTheDocument();
      expect(screen.getByRole('switch', { name: 'Admin mode enabled' })).toBeChecked();
    });

    it('is hidden from non-admins', () => {
      render(<NavBar />);
      expect(screen.queryByTestId('learner-mode-toggle')).not.toBeInTheDocument();
    });

    it('is hidden when logged out', async () => {
      setPlatformAdmin(true);
      const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(isLoggedIn).mockReturnValue(false);
      render(<NavBar />);
      expect(screen.queryByTestId('learner-mode-toggle')).not.toBeInTheDocument();
    });

    it('toggles the mode when clicked', () => {
      setPlatformAdmin(true);
      render(<NavBar />);
      fireEvent.click(screen.getByRole('switch'));
      expect(mockLearnerMode.toggleLearnerMode).toHaveBeenCalled();
    });

    it('sits after the tenant-configured right links, next to the bell', () => {
      setPlatformAdmin(true);
      vi.mocked(parseMarkdownLinks).mockReturnValue([
        { label: 'Docs', link: 'https://docs.example.com' },
      ] as any);
      render(<NavBar />);
      const slot = screen.getByTestId('mode-switcher-slot');
      expect(slot.lastElementChild).toBe(screen.getByTestId('learner-mode-toggle'));
    });

    it('treats an admin previewing the learner view as a non-admin for notifications', () => {
      setPlatformAdmin(true);
      mockLearnerMode.isInstructorMode = false;
      render(<NavBar />);
      expect(screen.getByRole('switch', { name: 'Admin mode disabled' })).not.toBeChecked();
      expect(screen.getByTestId('notification-dropdown')).toHaveAttribute('data-is-admin', 'false');
    });

    it('passes admin to notifications in admin mode', () => {
      setPlatformAdmin(true);
      render(<NavBar />);
      expect(screen.getByTestId('notification-dropdown')).toHaveAttribute('data-is-admin', 'true');
    });
  });

  // The SDK shell places the credit balance just left of the bell, as on
  // OS, and runs the visibility formula itself (stripe on, paywall tenant,
  // live admin or trial user); the wrapper's job is to feed it the facts.
  describe('credit balance', () => {
    const setPlatformAdmin = (isPlatformAdmin: boolean) =>
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: isPlatformAdmin, is_department_admin: false },
      } as any);

    beforeEach(() => {
      mockCurrentTenant.current = { key: 'test-tenant', show_paywall: true };
      mockOnTrial.current = false;
    });

    it('feeds the SDK the tenant, the paywall flag, the ecommerce switch and the identity', () => {
      setPlatformAdmin(true);
      render(<NavBar />);
      const cfg = screen.getByTestId('credit-balance-config');
      expect(cfg).toHaveAttribute('data-tenant', 'test-tenant');
      expect(cfg).toHaveAttribute('data-paywall', 'true');
      expect(cfg).toHaveAttribute('data-stripe', 'true');
      expect(cfg).toHaveAttribute('data-live-admin', 'true');
      expect(cfg).toHaveAttribute('data-trial', 'false');
      expect(cfg).toHaveAttribute('data-main', 'main');
      expect(cfg).toHaveAttribute('data-email', 'test-user@example.com');
      expect(cfg).toHaveAttribute('data-user', 'test-user');
    });

    it('treats an admin previewing the learner view as not live, like notifications', () => {
      setPlatformAdmin(true);
      mockLearnerMode.isInstructorMode = false;
      render(<NavBar />);
      expect(screen.getByTestId('credit-balance-config')).toHaveAttribute(
        'data-live-admin',
        'false',
      );
    });

    it('reports a free-trial user so the SDK shows the balance to them too', () => {
      mockOnTrial.current = true;
      render(<NavBar />);
      const cfg = screen.getByTestId('credit-balance-config');
      expect(cfg).toHaveAttribute('data-live-admin', 'false');
      expect(cfg).toHaveAttribute('data-trial', 'true');
    });

    it('passes no tenant facts before the current tenant is known', () => {
      mockCurrentTenant.current = null;
      render(<NavBar />);
      expect(screen.getByTestId('credit-balance-config')).toHaveAttribute(
        'data-paywall',
        'undefined',
      );
    });

    it('feeds nothing when logged out', () => {
      vi.mocked(isLoggedIn).mockReturnValue(false);
      render(<NavBar />);
      expect(screen.queryByTestId('credit-balance-config')).not.toBeInTheDocument();
    });
  });

  describe('catalog page title', () => {
    it('shows "Explore Content" in the left cluster on the catalog page', () => {
      mockPathname = '/platform/test-tenant/discover';
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Explore Content' })).toBeInTheDocument();
    });

    it('is absent off the catalog page', () => {
      render(<NavBar />);
      expect(screen.queryByText('Explore Content')).not.toBeInTheDocument();
    });

    it('shows "Notifications" on the notifications page', () => {
      mockPathname = '/platform/test-tenant/notifications';
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Notifications' })).toBeInTheDocument();
    });

    it('shows "Studio" on the Studio home only', () => {
      mockPathname = '/platform/test-tenant/studio';
      const { unmount } = render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Studio' })).toBeInTheDocument();
      unmount();

      mockPathname = '/platform/test-tenant/studio/courses/course-v1%3Aorg%2BC1%2B2026/details';
      render(<NavBar />);
      expect(screen.queryByRole('heading', { name: 'Studio' })).not.toBeInTheDocument();
    });

    it('shows "Analytics" on analytics pages (including sub-pages) with extra left padding on md+', () => {
      mockPathname = '/platform/test-tenant/analytics/users';
      render(<NavBar />);
      const title = screen.getByRole('heading', { name: 'Analytics' });
      expect(title).toBeInTheDocument();
      // 12px from the md breakpoint up; mobile keeps the default alignment.
      expect(title).toHaveClass('md:pl-3');
    });
  });

  describe('certificates heading', () => {
    beforeEach(() => {
      mockGetCredential.mockReset();
      mockGetCredential.mockReturnValue({ data: undefined });
    });

    it('titles the certificates list with its subtitle, without fetching a certificate', () => {
      mockPathname = '/platform/test-tenant/certificates';
      render(<NavBar />);
      expect(screen.getByRole('heading', { level: 1, name: 'Certificates' })).toBeInTheDocument();
      expect(screen.getByTestId('navbar-page-subtitle')).toHaveTextContent(
        'Define the certificates your courses and programs award',
      );
      expect(mockGetCredential).toHaveBeenCalledWith(
        { org: 'test-tenant', username: 'test-user', entityId: '' },
        { skip: true },
      );
    });

    it("titles a certificate's page with its name, type and issuer", () => {
      mockPathname = '/platform/test-tenant/certificates/abc%20123';
      mockGetCredential.mockReturnValue({
        data: {
          name: 'Newest certificate',
          credentialType: 'COURSE_CERTIFICATE',
          issuerDetails: { name: 'babatunde' },
        },
      });
      render(<NavBar />);
      expect(mockGetCredential).toHaveBeenCalledWith(
        { org: 'test-tenant', username: 'test-user', entityId: 'abc 123' },
        { skip: false },
      );
      const title = screen.getByRole('heading', { level: 1, name: 'Newest certificate' });
      expect(title).toHaveAttribute('title', 'Newest certificate');
      expect(screen.getByTestId('navbar-page-subtitle')).toHaveTextContent(
        'Course certificate · Issued by babatunde',
      );
    });

    it('leaves the issuer out when there is none', () => {
      mockPathname = '/platform/test-tenant/certificates/abc';
      mockGetCredential.mockReturnValue({
        data: { name: 'Cert', credentialType: null, issuerDetails: null },
      });
      render(<NavBar />);
      expect(screen.getByTestId('navbar-page-subtitle')).toHaveTextContent(/^Certificate$/);
    });

    it('stays empty while the certificate loads, and is absent elsewhere or logged out', () => {
      mockPathname = '/platform/test-tenant/certificates/abc';
      const { rerender } = render(<NavBar />);
      expect(screen.queryByTestId('navbar-page-heading')).not.toBeInTheDocument();

      mockPathname = '/platform/test-tenant/home';
      rerender(<NavBar />);
      expect(screen.queryByTestId('navbar-page-heading')).not.toBeInTheDocument();

      mockPathname = '/platform/test-tenant/certificates';
      vi.mocked(isLoggedIn).mockReturnValue(false);
      rerender(<NavBar />);
      expect(screen.queryByTestId('navbar-page-heading')).not.toBeInTheDocument();
    });
  });

  describe('issued certificate heading', () => {
    beforeEach(() => {
      mockGetPublicCertificate.mockReset();
      mockGetPublicCertificate.mockReturnValue({ data: undefined });
    });

    it('titles a certificate viewed in the app with what it is and whose it is', () => {
      mockPathname = '/platform/test-tenant/credentials/abc%20123';
      mockGetPublicCertificate.mockReturnValue({
        data: {
          entityId: 'abc 123',
          issuedOn: '2026-11-26 07:38:08+00:00',
          credentialDetails: { name_override: 'Diploma' },
          recipient: { name: 'Ada Lovelace' },
          course: { name: 'Logic I' },
        },
      });
      render(<NavBar />);
      expect(mockGetPublicCertificate).toHaveBeenCalledWith('abc 123', { skip: false });
      expect(screen.getByRole('heading', { level: 1, name: 'Diploma' })).toBeInTheDocument();
      expect(screen.getByTestId('navbar-page-subtitle')).toHaveTextContent(
        'Issued to Ada Lovelace on Nov 26, 2026',
      );
    });

    it('falls back to the issue date alone, and stays empty while loading or off the route', () => {
      mockPathname = '/platform/test-tenant/credentials/abc';
      mockGetPublicCertificate.mockReturnValue({
        data: {
          entityId: 'abc',
          issuedOn: '2026-11-26 07:38:08+00:00',
          credentialDetails: {},
          recipient: null,
          course: null,
        },
      });
      const { rerender } = render(<NavBar />);
      expect(
        screen.getByRole('heading', { level: 1, name: 'Certificate of Achievement' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('navbar-page-subtitle')).toHaveTextContent(
        'Issued on Nov 26, 2026',
      );

      mockGetPublicCertificate.mockReturnValue({ data: undefined });
      rerender(<NavBar />);
      expect(screen.queryByTestId('navbar-page-heading')).not.toBeInTheDocument();

      // Off the route the title is not mounted at all, so nothing is looked up.
      const lookups = mockGetPublicCertificate.mock.calls.length;
      mockPathname = '/platform/test-tenant/certificates';
      rerender(<NavBar />);
      expect(screen.getByRole('heading', { level: 1, name: 'Certificates' })).toBeInTheDocument();
      expect(mockGetPublicCertificate).toHaveBeenCalledTimes(lookups);
    });
  });

  describe('course title', () => {
    it('is absent off course pages', () => {
      render(<NavBar />);
      expect(screen.queryByText('Course Alpha')).not.toBeInTheDocument();
      expect(mockHandleFetchCourseMetaData).not.toHaveBeenCalled();
    });

    it('shows the current course name as a heading on a course about page', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      expect(await screen.findByRole('heading', { name: 'Course Alpha' })).toBeInTheDocument();
      expect(mockHandleFetchCourseMetaData).toHaveBeenCalledWith('course-v1:main+AAA+2026');
    });

    it('prefers display_name over title when the metadata has both', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      expect(await screen.findByRole('heading', { name: 'Course Alpha' })).toBeInTheDocument();
      expect(screen.queryByText('Alpha (title)')).not.toBeInTheDocument();
    });

    it('falls back to title when the metadata has no display_name', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+CCC+2026';
      render(<NavBar />);
      expect(await screen.findByRole('heading', { name: 'Course Gamma' })).toBeInTheDocument();
    });

    it('shows the current course name on course-content detail pages', async () => {
      mockPathname = '/platform/test-tenant/course-content/course-v1:main+BBB+2026/progress';
      render(<NavBar />);
      expect(await screen.findByRole('heading', { name: 'Course Beta' })).toBeInTheDocument();
    });

    it('renders no title while the metadata is loading', () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      // Never resolves within this test — the slot must stay empty rather
      // than showing a label derived from the course id.
      mockHandleFetchCourseMetaData.mockReturnValue(new Promise(() => {}) as any);
      render(<NavBar />);
      expect(screen.queryByTestId('navbar-page-title')).not.toBeInTheDocument();
    });

    it('shows the course name on the about page while logged out', async () => {
      // The about page is publicly reachable, so the title must not be gated
      // on login the way the program / pathway titles are.
      const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(isLoggedIn).mockReturnValue(false);
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      expect(await screen.findByRole('heading', { name: 'Course Alpha' })).toBeInTheDocument();
    });

    it('does not render the old enrolled-courses dropdown', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      await screen.findByRole('heading', { name: 'Course Alpha' });
      expect(screen.queryByLabelText('Switch course')).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    });

    it('nudges the title left by 11px on course-content pages on tablet/desktop', async () => {
      mockPathname = '/platform/test-tenant/course-content/course-v1:main+BBB+2026/course';
      render(<NavBar />);
      const title = await screen.findByRole('heading', { name: 'Course Beta' });
      expect(title).toHaveStyle({ marginLeft: '-11px' });
    });

    it('keeps the default title alignment on course-content pages on mobile', async () => {
      mockIsTabletUp.current = false;
      mockPathname = '/platform/test-tenant/course-content/course-v1:main+BBB+2026/course';
      render(<NavBar />);
      const title = await screen.findByRole('heading', { name: 'Course Beta' });
      expect(title.style.marginLeft).toBe('');
    });

    it('does not nudge the title on the course ABOUT page', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      const title = await screen.findByRole('heading', { name: 'Course Alpha' });
      expect(title.style.marginLeft).toBe('');
    });

    it('renders no title when the metadata has neither display_name nor title', async () => {
      mockPathname = '/platform/test-tenant/courses/course-v1:other+XYZ+2026';
      render(<NavBar />);
      await vi.waitFor(() =>
        expect(mockHandleFetchCourseMetaData).toHaveBeenCalledWith('course-v1:other+XYZ+2026'),
      );
      // No id-derived fallback — the raw id reads as noise.
      expect(screen.queryByTestId('navbar-page-title')).not.toBeInTheDocument();
      expect(screen.queryByText('XYZ 2026')).not.toBeInTheDocument();
    });
  });

  describe('truncated page titles', () => {
    const widths = { scroll: 0, client: 0 };
    let restore: (() => void)[] = [];

    beforeEach(() => {
      widths.scroll = 0;
      widths.client = 0;
      restore = (['scrollWidth', 'clientWidth'] as const).map((prop) => {
        const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
        Object.defineProperty(HTMLElement.prototype, prop, {
          configurable: true,
          get: () => (prop === 'scrollWidth' ? widths.scroll : widths.client),
        });
        return () => {
          // jsdom defines these on Element.prototype, so there is normally no
          // own descriptor to put back — the stub has to be deleted instead.
          if (original) Object.defineProperty(HTMLElement.prototype, prop, original);
          else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
        };
      });
    });

    afterEach(() => {
      restore.forEach((fn) => fn());
      vi.unstubAllGlobals();
    });

    it('shows an info button that reveals the full title on click', async () => {
      widths.scroll = 600;
      widths.client = 200;
      mockPathname = '/platform/test-tenant/course-content/course-v1:main+BBB+2026/agent';
      render(<NavBar />);
      // The ⓘ only renders once the truncation effect has run, so waiting for
      // it is what makes the `title` assertion safe.
      const info = await screen.findByRole('button', { name: 'Show full title' });
      expect(screen.getByRole('heading', { name: 'Course Beta' })).toHaveAttribute(
        'title',
        'Course Beta',
      );

      fireEvent.click(info);
      expect(await screen.findByRole('dialog', { name: 'Full page title' })).toHaveTextContent(
        'Course Beta',
      );
    });

    it('shows no info button when the title fits', async () => {
      widths.scroll = 200;
      widths.client = 200;
      mockPathname = '/platform/test-tenant/courses/course-v1:main+AAA+2026';
      render(<NavBar />);
      const title = await screen.findByRole('heading', { name: 'Course Alpha' });
      expect(title).not.toHaveAttribute('title');
      expect(screen.queryByRole('button', { name: 'Show full title' })).not.toBeInTheDocument();
    });

    it.each([
      ['program', '/platform/test-tenant/programs/program-alpha', 'Program Alpha'],
      ['pathway', '/platform/test-tenant/pathways/uuid-alpha', 'Pathway Alpha'],
    ])('reveals the full %s title on click', async (_kind, pathname, name) => {
      widths.scroll = 600;
      widths.client = 200;
      mockPathname = pathname;
      render(<NavBar />);
      const info = await screen.findByRole('button', { name: 'Show full title' });
      expect(screen.getByRole('heading', { name })).toHaveAttribute('title', name);

      fireEvent.click(info);
      expect(await screen.findByTestId('navbar-page-title-full')).toHaveTextContent(name);
    });

    it('re-measures on resize and drops the info button once the title fits again', async () => {
      const observers: Array<{
        cb: ResizeObserverCallback;
        observe: ReturnType<typeof vi.fn>;
        disconnect: ReturnType<typeof vi.fn>;
      }> = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe = vi.fn();
          unobserve = vi.fn();
          disconnect = vi.fn();
          constructor(public cb: ResizeObserverCallback) {
            observers.push(this);
          }
        },
      );
      widths.scroll = 600;
      widths.client = 200;
      mockPathname = '/platform/test-tenant/programs/program-alpha';
      const { unmount } = render(<NavBar />);
      await screen.findByRole('button', { name: 'Show full title' });

      const observer = observers.at(-1)!;
      expect(observer.observe).toHaveBeenCalledWith(
        screen.getByRole('heading', { name: 'Program Alpha' }),
      );

      widths.scroll = 200;
      act(() => observer.cb([], observer as unknown as ResizeObserver));
      expect(screen.queryByRole('button', { name: 'Show full title' })).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Program Alpha' })).not.toHaveAttribute('title');

      unmount();
      expect(observer.disconnect).toHaveBeenCalled();
    });
  });

  describe('course controls portal slot', () => {
    it('renders the (empty) slot the course layout portals its controls into, inside the left cluster', () => {
      render(<NavBar />);
      const slot = document.getElementById(NAVBAR_COURSE_CONTROLS_ID);
      expect(slot).toBeInTheDocument();
      expect(slot).toBeEmptyDOMElement();
      expect(screen.getByTestId('left-slot').contains(slot)).toBe(true);
    });

    it('renders the slot on course-content pages too (same node, filled by the layout)', async () => {
      mockPathname = '/platform/test-tenant/course-content/course-v1:main+BBB+2026/agent';
      render(<NavBar />);
      await screen.findByRole('heading', { name: 'Course Beta' });
      expect(document.getElementById(NAVBAR_COURSE_CONTROLS_ID)).toBeInTheDocument();
    });
  });

  describe('program title', () => {
    it('shows the current program name as a heading on a program page', () => {
      mockPathname = '/platform/test-tenant/programs/program-alpha';
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Program Alpha' })).toBeInTheDocument();
    });

    it('does not search the catalog when the enrollments already name the program', () => {
      mockPathname = '/platform/test-tenant/programs/program-alpha';
      render(<NavBar />);
      expect(mockProgramSearch).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ skip: true }),
      );
    });

    it('takes the name from the catalog search when the viewer is not enrolled', () => {
      mockPathname = '/platform/test-tenant/programs/unenrolled-program';
      mockProgramSearch.mockReturnValue({
        data: { results: [{ type: 'programs', data: { name: 'Unenrolled Program' } }] },
      });
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Unenrolled Program' })).toBeInTheDocument();
      expect(mockProgramSearch).toHaveBeenLastCalledWith(
        [expect.objectContaining({ programId: 'unenrolled-program', content: ['programs'] })],
        expect.objectContaining({ skip: false }),
      );
    });

    it('falls back to the program id until a name is found', () => {
      mockPathname = '/platform/test-tenant/programs/unknown-program';
      mockProgramSearch.mockReturnValue({ data: undefined });
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'unknown-program' })).toBeInTheDocument();
    });

    it('is absent off program pages', () => {
      render(<NavBar />);
      expect(screen.queryByText('Program Alpha')).not.toBeInTheDocument();
    });
  });

  describe('pathway title', () => {
    it('shows the current pathway name as a heading on a pathway page', () => {
      mockPathname = '/platform/test-tenant/pathways/uuid-alpha';
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Pathway Alpha' })).toBeInTheDocument();
    });

    it('falls back to a generic label for an unknown pathway', () => {
      mockPathname = '/platform/test-tenant/pathways/unknown-uuid';
      render(<NavBar />);
      expect(screen.getByRole('heading', { name: 'Pathway' })).toBeInTheDocument();
    });

    it('is absent off pathway pages', () => {
      render(<NavBar />);
      expect(screen.queryByText('Pathway Alpha')).not.toBeInTheDocument();
    });
  });

  describe('when logged out', () => {
    beforeEach(async () => {
      const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(isLoggedIn).mockReturnValue(false);
    });

    it('renders Log In and Sign Up via the SDK slot', () => {
      render(<NavBar />);
      expect(screen.getByRole('button', { name: 'Log In' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign Up' })).toBeInTheDocument();
    });

    it('does not render notification dropdown or profile button', () => {
      render(<NavBar />);
      expect(screen.queryByTestId('notification-dropdown')).not.toBeInTheDocument();
      expect(screen.queryByTestId('user-profile-button')).not.toBeInTheDocument();
    });

    it('triggers the join-tenant redirect from the login buttons', async () => {
      const { redirectToAuthSpaJoinTenant } = await import('@/utils/helpers');
      render(<NavBar />);
      fireEvent.click(screen.getByRole('button', { name: 'Log In' }));
      expect(redirectToAuthSpaJoinTenant).toHaveBeenCalledWith('test-tenant', undefined, true);
    });
  });

  it('renders the onboarding header slot for the page to portal into', () => {
    const { container } = render(<NavBar />);

    const slot = container.querySelector('#navbar-onboarding-header');
    expect(slot).not.toBeNull();
    // Empty here — only the onboarding page fills it.
    expect(slot!.childElementCount).toBe(0);
  });

  // The single /onboarding route runs the admin setup flow or the tenant's user
  // onboarding; this switch is how an admin moves between them, and it writes
  // the choice to the URL the page reads.
  //
  // Skipped while the switch itself is parked: `onboardingFlowSwitch` in
  // components/nav-bar.tsx renders null and its JSX is commented out. Un-skip
  // together with that block.
  describe.skip('onboarding flow switch', () => {
    const switchControl = () => screen.queryByRole('switch', { name: 'Show admin setup flow' });

    it('is offered to an admin on the onboarding route, naming both flows', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);

      expect(switchControl()).toBeInTheDocument();
      // Both sides are labelled, so the flow you are not in is the way back.
      expect(screen.getByText('Admin')).toBeInTheDocument();
      expect(screen.getByText('User')).toBeInTheDocument();
    });

    it('is hidden from non-admins, who only ever get the member flow', () => {
      mockIsAdmin.current = false;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);

      expect(switchControl()).not.toBeInTheDocument();
    });

    it('is hidden away from the onboarding route', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/home';

      render(<NavBar />);

      expect(switchControl()).not.toBeInTheDocument();
    });

    it('is hidden when logged out', async () => {
      const { isLoggedIn } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(isLoggedIn).mockReturnValue(false);
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);

      expect(switchControl()).not.toBeInTheDocument();
    });

    it("carries the theme blue when switched on, like the app's other switches", () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);

      expect(switchControl()!.className).toContain('data-[state=checked]:bg-[var(--primary)]');
    });

    it('rests on the member flow when the tenant has one configured', async () => {
      const { useTenantMetadata } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(useTenantMetadata).mockReturnValue({
        metadata: {
          user_onboarding_form: {
            enabled: true,
            sections: [],
            agent: { mentor_unique_id: 'agent-1' },
          },
        },
      } as any);
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);

      // No param yet, but the page is showing the member flow — the thumb has
      // to rest on User, or the switch would misreport where the admin is.
      expect(switchControl()).not.toBeChecked();
      expect(screen.getByText('User').className).toContain('font-semibold');
    });

    it('turns on the member-flow preview through the URL', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      render(<NavBar />);
      fireEvent.click(switchControl()!);

      expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/onboarding?flow=user');
    });

    it('reflects the previewing state and switches back to the admin flow', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';
      mockSearchParams = new URLSearchParams('flow=user');

      render(<NavBar />);

      // Checked is the admin flow, so previewing the member flow is the off
      // state — the thumb sits left, on the "User" label.
      expect(switchControl()).not.toBeChecked();

      fireEvent.click(switchControl()!);

      // Explicit either way: with the default depending on the tenant's setup,
      // a bare URL would not pin the side the admin just picked.
      expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/onboarding?flow=admin');
    });

    it('emphasises whichever flow is on screen', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      const { rerender } = render(<NavBar />);

      expect(screen.getByText('Admin').className).toContain('font-semibold');
      expect(screen.getByText('User').className).toContain('opacity-60');

      mockSearchParams = new URLSearchParams('flow=user');
      rerender(<NavBar />);

      expect(screen.getByText('User').className).toContain('font-semibold');
      expect(screen.getByText('Admin').className).toContain('opacity-60');
    });

    it('rests the thumb on the side naming the flow you are in', () => {
      mockIsAdmin.current = true;
      mockPathname = '/platform/test-tenant/onboarding';

      const { rerender } = render(<NavBar />);

      // The thumb travels left→right as `checked` goes false→true, so the
      // labels and the polarity have to agree: User left / off, Admin right /
      // on. Otherwise the thumb points at the flow you just left.
      const [left, , right] = Array.from(screen.getByTestId('onboarding-flow-toggle').children);
      expect(left).toHaveTextContent('User');
      expect(right).toHaveTextContent('Admin');
      expect(switchControl()).toBeChecked();

      mockSearchParams = new URLSearchParams('flow=user');
      rerender(<NavBar />);

      expect(switchControl()).not.toBeChecked();
    });
  });
});

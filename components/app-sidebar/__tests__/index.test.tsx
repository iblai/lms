import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockPathname = '/platform/test-tenant/home';
let mockSearch = '';

const mockLearnerMode = vi.hoisted(() => ({ isInstructorMode: true, toggleLearnerMode: vi.fn() }));
vi.mock('@/hooks/use-learner-mode', () => ({ useLearnerMode: () => mockLearnerMode }));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: mockPush, replace: mockReplace })),
  usePathname: vi.fn(() => mockPathname),
  useSearchParams: vi.fn(() => new URLSearchParams(mockSearch)),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/config', () => ({
  config: {
    settings: {
      hideDiscoverTab: vi.fn(() => false),
      studioHeaderMenuEnabled: vi.fn(() => true),
      aiAnalyticsHeaderMenuEnabled: vi.fn(() => true),
      enableRBAC: vi.fn(() => true),
      mainPlatformKey: vi.fn(() => 'main'),
      appName: vi.fn(() => 'skills'),
      platformBaseDomain: vi.fn(() => 'example.com'),
      enableGravatarOnProfilePic: vi.fn(() => 'true'),
      helpCenterUrl: vi.fn(() => 'https://ibl.ai/support'),
    },
    urls: {
      studioUrl: vi.fn(() => 'https://studio.example.com'),
      auth: vi.fn(() => 'https://auth.example.com'),
    },
  },
}));

vi.mock('@/hooks/use-tenant-param', () => ({
  useTenantParam: () => 'test-tenant',
}));

vi.mock('@/utils/helpers', () => ({
  getUserName: vi.fn(() => 'test-user'),
  getUserEmail: vi.fn(() => 'test-user@example.com'),
  onAccountDeleted: vi.fn(),
}));

vi.mock('@/utils/discover-visibility', () => ({
  isDiscoverEnabled: vi.fn(() => true),
}));

vi.mock('@/utils/course-content-mode', () => ({
  WATCHER_RBAC_RESOURCE: '/watchedgroups/#list',
}));

// checkRbacPermission is exercised for real gate combinations: grant a
// resource by adding it to mockRbacPermissions.
let mockRbacPermissions: string[] = [];
vi.mock('@/hoc', () => ({
  checkRbacPermission: vi.fn(
    (permissions: any, resource: string) =>
      Array.isArray(permissions) && permissions.includes(resource),
  ),
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: vi.fn(() => mockRbacPermissions),
}));

vi.mock('@/features/rbac', () => ({
  selectRbacPermissions: vi.fn(),
}));

vi.mock('@/services/core', () => ({
  useGetDepartmentMemberCheckQuery: vi.fn(() => ({
    data: { is_platform_admin: false, is_department_admin: false },
  })),
}));

vi.mock('@/utils/localstorage', () => ({
  useCurrentTenant: vi.fn(() => ({ currentTenant: { key: 'test-tenant' } })),
  useUserTenants: vi.fn(() => ({ userTenants: [{ key: 'test-tenant' }] })),
  canMonetize: vi.fn(() => true),
}));

vi.mock('@/components/logo', () => ({
  Logo: () => <div data-testid="logo" />,
}));

// `getVisibleAnalyticsTabs` is stubbed rather than run for real — the SDK owns
// (and tests) the watcher rule; here we only care that the sidebar honours
// whatever it returns. Defaults to every tab; override per test to narrow.
const ALL_TABS = [
  '',
  'users',
  'courses',
  'programs',
  'topics',
  'transcripts',
  'financial',
  'audit',
  'monetization',
  'reports',
];
const mockGetVisibleAnalyticsTabs = vi.hoisted(() => vi.fn());

const mockExecuteWithTrialCheck = vi.hoisted(() => vi.fn((action: () => unknown) => action()));
const mockTrialGate = vi.hoisted(() => ({ current: false }));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  isLoggedIn: vi.fn(() => true),
  useTenantMetadata: vi.fn(() => ({ metadata: {} })),
  getVisibleAnalyticsTabs: mockGetVisibleAnalyticsTabs,
  useShowFreeTrialDialog: () => ({
    executeWithTrialCheck: mockExecuteWithTrialCheck,
    isNewlyUserOnPreFreeOrAdvertisingMode: () => mockTrialGate.current,
  }),
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  InviteUserDialog: ({ tenant, isOpen, onClose }: any) =>
    isOpen ? (
      <div data-testid="invite-dialog" data-tenant={tenant}>
        <button onClick={onClose}>Close invite</button>
      </div>
    ) : null,
}));

// Faithful placement stub of the SDK sidebar shell: renders the logo and
// footer slots, walks the sections config (custom rows are rendered in both
// the expanded and the collapsed rail so the wrapper's FlatNavRow covers
// both), and exposes the open-section + footer-action callbacks as buttons.
const mockOnAfterNav = vi.fn();
vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  PLATFORM_SIDEBAR_NAV_MUTED: '#8a8a8e',
  PlatformSidebarCollapsedLabelFlyout: ({ label, children }: any) => (
    <div data-testid={`flyout-${label}`}>{children}</div>
  ),
  UserProfileModal: ({
    isOpen,
    onClose,
    targetTab,
    params,
    email,
    tenants,
    currentSPA,
    showGradebookTab,
    onAccountDeleted,
    certificateUrl,
  }: any) =>
    isOpen ? (
      <div
        data-certificate-url={certificateUrl?.('a 1')}
        data-testid="profile-modal"
        data-tab={targetTab}
        data-tenant={params.tenantKey}
        data-admin={String(params.isAdmin)}
        data-email={email}
        data-tenants={tenants.map((t: any) => t.key).join(',')}
        data-spa={currentSPA}
        data-gradebook={String(showGradebookTab)}
      >
        <button onClick={onClose}>Close profile</button>
        <button onClick={onAccountDeleted}>Delete account</button>
      </div>
    ) : null,
  PlatformAccountSheet: ({ tab, username, helpUrl, enableRbac, onClose, onInviteClick }: any) =>
    tab ? (
      <div
        data-testid="account-sheet"
        data-tab={tab}
        data-username={username}
        data-help-url={helpUrl}
        data-enable-rbac={String(enableRbac)}
      >
        <button onClick={onClose}>Close account sheet</button>
        <button onClick={onInviteClick}>Invite from sheet</button>
      </div>
    ) : null,
  PlatformSidebar: ({
    logo,
    primaryAction,
    sections,
    openSectionId,
    onOpenSectionChange,
    footer,
  }: any) => (
    <div
      data-testid="platform-sidebar"
      data-open-section={openSectionId ?? ''}
      data-primary-action={String(primaryAction)}
    >
      <div data-testid="logo-slot">{logo}</div>
      <div data-testid="sections">
        {sections.map((section: any) => {
          if (section.type === 'divider') {
            return <hr key={section.id} data-testid={`divider-${section.id}`} />;
          }
          if (section.type === 'menu') {
            return (
              <div key={section.menu.id} data-testid={`menu-${section.menu.id}`}>
                <span>{section.menu.label}</span>
                {section.menu.items.map((item: any) => (
                  <a key={item.id} href={item.href} data-exact={String(!!item.exact)}>
                    {item.label}
                  </a>
                ))}
              </div>
            );
          }
          return (
            <div key={section.id} data-testid={`section-${section.id}`}>
              <div data-testid={`section-${section.id}-expanded`}>
                {section.render({ collapsed: false, onAfterNav: mockOnAfterNav })}
              </div>
              <div data-testid={`section-${section.id}-collapsed`}>
                {section.render({ collapsed: true, onAfterNav: mockOnAfterNav })}
              </div>
            </div>
          );
        })}
      </div>
      <button onClick={() => onOpenSectionChange('analytics')}>Force open analytics</button>
      <button onClick={() => onOpenSectionChange(null)}>Force close section</button>
      <div
        data-testid="sidebar-footer"
        data-is-admin={String(footer.isAdmin)}
        data-is-live-admin={String(footer.isLiveAdmin)}
        data-show-trial-gated={String(footer.showTrialGatedAdminMenu)}
        data-enable-rbac={String(footer.enableRbac)}
        data-tenant-key={footer.tenantKey}
        data-current-tenant-key={footer.currentTenant.key}
        data-enable-monetization={String(footer.currentTenant.enable_monetization)}
        data-notifications-allowed={String(footer.notificationsAllowed)}
        data-invites-allowed={String(footer.invitesUserTypeAllowed)}
      >
        {[
          'notifications',
          'invites',
          'management',
          'api',
          'secrets',
          'monetization',
          'advanced',
        ].map((actionId) => (
          <button key={actionId} onClick={() => footer.onAction(actionId)}>
            {`footer-${actionId}`}
          </button>
        ))}
      </div>
    </div>
  ),
}));

import { AppSidebar } from '../index';
import { isLoggedIn } from '@iblai/iblai-js/web-utils';
import { isDiscoverEnabled } from '@/utils/discover-visibility';
import { config } from '@/lib/config';
import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { canMonetize, useCurrentTenant, useUserTenants } from '@/utils/localstorage';
import { getUserName, onAccountDeleted } from '@/utils/helpers';

const expandedRow = (id: string) =>
  within(screen.getByTestId(`section-${id}-expanded`)).getByRole('button');
const collapsedRow = (id: string) =>
  within(screen.getByTestId(`section-${id}-collapsed`)).getByRole('button');

describe('AppSidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/platform/test-tenant/home';
    mockSearch = '';
    mockRbacPermissions = [];
    mockLearnerMode.isInstructorMode = true;
    mockGetVisibleAnalyticsTabs.mockReturnValue(ALL_TABS);
    vi.mocked(isLoggedIn).mockReturnValue(true);
    vi.mocked(isDiscoverEnabled).mockReturnValue(true);
    vi.mocked(config.settings.aiAnalyticsHeaderMenuEnabled).mockReturnValue(true);
    vi.mocked(config.settings.studioHeaderMenuEnabled).mockReturnValue(true);
    vi.mocked(config.settings.enableRBAC).mockReturnValue(true);
    vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
      data: { is_platform_admin: false, is_department_admin: false },
    } as any);
    vi.mocked(canMonetize).mockReturnValue(true);
    vi.mocked(useUserTenants).mockReturnValue({ userTenants: [{ key: 'test-tenant' }] } as any);
    vi.mocked(useCurrentTenant).mockReturnValue({ currentTenant: { key: 'test-tenant' } } as any);
    vi.mocked(getUserName).mockReturnValue('test-user');
  });

  it('renders nothing when logged out', () => {
    vi.mocked(isLoggedIn).mockReturnValue(false);
    const { container } = render(<AppSidebar />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the logo linked to the tenant home', () => {
    render(<AppSidebar />);
    const logoLink = screen.getByRole('link', { name: 'Home' });
    expect(logoLink).toHaveAttribute('href', '/platform/test-tenant/home');
    expect(within(logoLink).getByTestId('logo')).toBeInTheDocument();
    expect(screen.getByTestId('platform-sidebar')).toHaveAttribute('data-primary-action', 'null');
  });

  it('renders the core nav rows and the library divider', () => {
    render(<AppSidebar />);
    for (const id of [
      'home',
      'courses',
      'programs',
      'pathways',
      'discover',
      'gradebook',
      'credentials',
      'skills',
    ]) {
      expect(screen.getByTestId(`section-${id}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId('divider-library-divider')).toBeInTheDocument();
    expect(expandedRow('home')).toHaveTextContent('Home');
    expect(expandedRow('courses')).toHaveTextContent('Courses');
  });

  it('marks the Discover row as the product-tour target in both rails', () => {
    render(<AppSidebar />);
    expect(expandedRow('discover')).toHaveAttribute('data-tour', 'discover');
    expect(collapsedRow('discover')).toHaveAttribute('data-tour', 'discover');
    expect(expandedRow('home')).not.toHaveAttribute('data-tour');
    expect(collapsedRow('courses')).not.toHaveAttribute('data-tour');
  });

  it('marks Studio and Certificates as product-tour targets for an admin', () => {
    vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
      data: { is_platform_admin: true, is_department_admin: false },
    } as any);
    render(<AppSidebar />);
    expect(expandedRow('studio')).toHaveAttribute('data-tour', 'studio');
    expect(collapsedRow('studio')).toHaveAttribute('data-tour', 'studio');
    expect(expandedRow('certificates')).toHaveAttribute('data-tour', 'certificates');
    expect(collapsedRow('certificates')).toHaveAttribute('data-tour', 'certificates');
  });

  describe('navigation clicks', () => {
    it('routes Home through the router and fires onAfterNav', () => {
      render(<AppSidebar />);
      fireEvent.click(expandedRow('home'));
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/home');
      expect(mockOnAfterNav).toHaveBeenCalled();
    });

    it('deep-links Courses into the enrolled catalog', () => {
      render(<AppSidebar />);
      fireEvent.click(expandedRow('courses'));
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/discover?content=courses&enrolled=true',
      );
    });

    it('deep-links Programs and Pathways into the enrolled catalog', () => {
      render(<AppSidebar />);
      fireEvent.click(expandedRow('programs'));
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/discover?content=programs&enrolled=true',
      );
      fireEvent.click(expandedRow('pathways'));
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/discover?content=pathways&enrolled=true',
      );
    });

    it('routes Discover to the unfiltered catalog', () => {
      render(<AppSidebar />);
      fireEvent.click(expandedRow('discover'));
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/discover');
    });

    it('navigates from the collapsed rail buttons too', () => {
      render(<AppSidebar />);
      expect(screen.getByTestId('flyout-Home')).toBeInTheDocument();
      const collapsed = collapsedRow('home');
      expect(collapsed).toHaveAttribute('aria-label', 'Home');
      fireEvent.click(collapsed);
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/home');
      expect(mockOnAfterNav).toHaveBeenCalled();
    });
  });

  describe('active states', () => {
    it('marks Home active on the home route (and collapsed rail)', () => {
      mockPathname = '/platform/test-tenant/home/';
      render(<AppSidebar />);
      expect(expandedRow('home').className).toContain('bg-[#eef6fc]');
      expect(collapsedRow('home').className).toContain('bg-[#eef6fc]');
      expect(expandedRow('gradebook').className).not.toContain('bg-[#eef6fc]');
    });

    it('marks Courses (not Discover) active on the enrolled courses catalog', () => {
      mockPathname = '/platform/test-tenant/discover';
      mockSearch = 'content=courses&enrolled=true';
      render(<AppSidebar />);
      expect(expandedRow('courses').className).toContain('bg-[#eef6fc]');
      expect(expandedRow('programs').className).not.toContain('bg-[#eef6fc]');
      expect(expandedRow('discover').className).not.toContain('bg-[#eef6fc]');
    });

    it('marks Discover active on the unfiltered catalog page', () => {
      mockPathname = '/platform/test-tenant/discover/';
      render(<AppSidebar />);
      expect(expandedRow('discover').className).toContain('bg-[#eef6fc]');
      expect(expandedRow('courses').className).not.toContain('bg-[#eef6fc]');
    });
  });

  describe('Discover gate', () => {
    it('hides the Discover row when the gate is off', () => {
      vi.mocked(isDiscoverEnabled).mockReturnValue(false);
      render(<AppSidebar />);
      expect(screen.queryByTestId('section-discover')).not.toBeInTheDocument();
    });
  });

  describe('Studio gate', () => {
    it('hides Studio for non-admins', () => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('section-studio')).not.toBeInTheDocument();
    });

    it('hides Studio when the config flag is off, even for admins', () => {
      vi.mocked(config.settings.studioHeaderMenuEnabled).mockReturnValue(false);
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: false },
      } as any);
      render(<AppSidebar />);
      expect(screen.queryByTestId('section-studio')).not.toBeInTheDocument();
    });

    it('shows Studio to platform admins and opens the native Studio page', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: false },
      } as any);
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      render(<AppSidebar />);
      fireEvent.click(expandedRow('studio'));
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/studio');
      expect(openSpy).not.toHaveBeenCalled();
      openSpy.mockRestore();
    });

    it('shows Studio to department admins', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: false, is_department_admin: true },
      } as any);
      render(<AppSidebar />);
      expect(screen.getByTestId('section-studio')).toBeInTheDocument();
    });
  });

  describe('Certificates gate', () => {
    it('hides Certificates for non-admins', () => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('section-certificates')).not.toBeInTheDocument();
    });

    it('shows Certificates to platform admins, between Studio and Analytics, and routes to the page', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: false },
      } as any);
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      render(<AppSidebar />);
      const ids = Array.from(screen.getByTestId('sections').children).map((node) =>
        node.getAttribute('data-testid'),
      );
      expect(ids.indexOf('section-certificates')).toBe(ids.indexOf('section-studio') + 1);
      expect(ids.indexOf('menu-analytics')).toBe(ids.indexOf('section-certificates') + 1);
      fireEvent.click(expandedRow('certificates'));
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/certificates');
      expect(mockOnAfterNav).toHaveBeenCalled();
    });

    it('shows Certificates to department admins', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: false, is_department_admin: true },
      } as any);
      render(<AppSidebar />);
      expect(screen.getByTestId('section-certificates')).toBeInTheDocument();
    });

    it('marks Certificates active on its own pages', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: false },
      } as any);
      mockPathname = '/platform/test-tenant/certificates/abc';
      render(<AppSidebar />);
      expect(expandedRow('certificates').className).toContain('bg-[#eef6fc]');
    });
  });

  describe('Analytics gate', () => {
    it('hides Analytics when the config flag is off, even with RBAC access', () => {
      vi.mocked(config.settings.aiAnalyticsHeaderMenuEnabled).mockReturnValue(false);
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      render(<AppSidebar />);
      expect(screen.queryByTestId('menu-analytics')).not.toBeInTheDocument();
    });

    it('hides Analytics when the flag is on but the user has no RBAC access', () => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('menu-analytics')).not.toBeInTheDocument();
    });

    it('shows Analytics with the can_view_analytics permission alone', () => {
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      render(<AppSidebar />);
      expect(screen.getByTestId('menu-analytics')).toBeInTheDocument();
    });

    it('shows Analytics with the watcher permission alone', () => {
      mockRbacPermissions = ['/watchedgroups/#list'];
      render(<AppSidebar />);
      expect(screen.getByTestId('menu-analytics')).toBeInTheDocument();
    });

    it('renders every analytics menu item with its tenant-scoped href', () => {
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      render(<AppSidebar />);
      const menu = screen.getByTestId('menu-analytics');
      const base = '/platform/test-tenant/analytics';
      const expectations: Array<[string, string]> = [
        ['Overview', base],
        ['Users', `${base}/users`],
        ['Courses', `${base}/courses`],
        ['Programs', `${base}/programs`],
        ['Topics', `${base}/topics`],
        ['Transcripts', `${base}/transcripts`],
        ['Costs', `${base}/financial`],
        ['Audit', `${base}/audit`],
        ['Data Reports', `${base}/reports`],
      ];
      for (const [label, href] of expectations) {
        expect(within(menu).getByText(label)).toHaveAttribute('href', href);
      }
      expect(within(menu).getByText('Overview')).toHaveAttribute('data-exact', 'true');
    });

    it('narrows the analytics menu to the tabs the SDK allows (pure watcher)', () => {
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      mockGetVisibleAnalyticsTabs.mockReturnValue(['courses', 'programs', 'reports']);

      render(<AppSidebar />);
      const menu = screen.getByTestId('menu-analytics');
      const base = '/platform/test-tenant/analytics';

      expect(within(menu).getByText('Courses')).toHaveAttribute('href', `${base}/courses`);
      expect(within(menu).getByText('Programs')).toHaveAttribute('href', `${base}/programs`);
      expect(within(menu).getByText('Data Reports')).toHaveAttribute('href', `${base}/reports`);

      for (const label of ['Overview', 'Users', 'Topics', 'Transcripts', 'Costs', 'Audit']) {
        expect(within(menu).queryByText(label)).not.toBeInTheDocument();
      }
    });

    it('force-opens the Analytics accordion when deep-linked into analytics', () => {
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics'];
      mockPathname = '/platform/test-tenant/analytics/users';
      render(<AppSidebar />);
      expect(screen.getByTestId('platform-sidebar')).toHaveAttribute(
        'data-open-section',
        'analytics',
      );
    });

    it('tracks the shell open/close section callbacks', () => {
      render(<AppSidebar />);
      const sidebar = screen.getByTestId('platform-sidebar');
      expect(sidebar).toHaveAttribute('data-open-section', '');
      fireEvent.click(screen.getByText('Force open analytics'));
      expect(screen.getByTestId('platform-sidebar')).toHaveAttribute(
        'data-open-section',
        'analytics',
      );
      fireEvent.click(screen.getByText('Force close section'));
      expect(screen.getByTestId('platform-sidebar')).toHaveAttribute('data-open-section', '');
    });
  });

  describe('profile rows', () => {
    it.each(['gradebook', 'credentials', 'skills'])(
      'opens the whole profile modal on %s, not a standalone dialog',
      (tab) => {
        render(<AppSidebar />);
        expect(screen.queryByTestId('profile-modal')).not.toBeInTheDocument();
        fireEvent.click(expandedRow(tab));
        expect(mockPush).not.toHaveBeenCalled();
        const modal = screen.getByTestId('profile-modal');
        expect(modal).toHaveAttribute('data-tab', tab);
        expect(modal).toHaveAttribute('data-tenant', 'test-tenant');
        expect(modal).toHaveAttribute('data-email', 'test-user@example.com');
        expect(modal).toHaveAttribute('data-tenants', 'test-tenant');
        expect(modal).toHaveAttribute('data-spa', 'skills');
        expect(modal).toHaveAttribute('data-gradebook', 'true');
      },
    );

    it('opens the profile modal from the collapsed rail too', () => {
      render(<AppSidebar />);
      fireEvent.click(collapsedRow('skills'));
      expect(screen.getByTestId('profile-modal')).toHaveAttribute('data-tab', 'skills');
    });

    it("passes the current tenant's admin flag to the profile modal", () => {
      vi.mocked(useCurrentTenant).mockReturnValue({
        currentTenant: { key: 'test-tenant', is_admin: true },
      } as any);
      render(<AppSidebar />);
      fireEvent.click(expandedRow('credentials'));
      expect(screen.getByTestId('profile-modal')).toHaveAttribute('data-admin', 'true');
    });

    it('closes the profile modal and wires account deletion to the LMS handler', () => {
      render(<AppSidebar />);
      fireEvent.click(expandedRow('credentials'));
      fireEvent.click(screen.getByText('Delete account'));
      expect(onAccountDeleted).toHaveBeenCalled();
      fireEvent.click(screen.getByText('Close profile'));
      expect(screen.queryByTestId('profile-modal')).not.toBeInTheDocument();
    });
  });

  describe('learner mode (admin previewing the learner view)', () => {
    beforeEach(() => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: true },
      } as any);
      mockRbacPermissions = ['/platforms/test-tenant/#can_view_analytics', '/watchedgroups/#list'];
      mockLearnerMode.isInstructorMode = false;
    });

    it('hides Studio, Certificates and Analytics', () => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('section-studio')).not.toBeInTheDocument();
      expect(screen.queryByTestId('section-certificates')).not.toBeInTheDocument();
      expect(screen.queryByTestId('menu-analytics')).not.toBeInTheDocument();
    });

    it('keeps the real admin flag but drops the live-admin signal for the footer', () => {
      render(<AppSidebar />);
      const footer = screen.getByTestId('sidebar-footer');
      expect(footer).toHaveAttribute('data-is-admin', 'true');
      expect(footer).toHaveAttribute('data-is-live-admin', 'false');
    });
  });

  describe('footer', () => {
    it('feeds the SDK footer the admin, RBAC, and monetization signals', () => {
      vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
        data: { is_platform_admin: true, is_department_admin: false },
      } as any);
      render(<AppSidebar />);
      const footer = screen.getByTestId('sidebar-footer');
      expect(footer).toHaveAttribute('data-is-admin', 'true');
      expect(footer).toHaveAttribute('data-is-live-admin', 'true');
      expect(footer).toHaveAttribute('data-enable-rbac', 'true');
      expect(footer).toHaveAttribute('data-tenant-key', 'test-tenant');
      expect(footer).toHaveAttribute('data-current-tenant-key', 'test-tenant');
      expect(footer).toHaveAttribute('data-enable-monetization', 'true');
      expect(footer).toHaveAttribute('data-notifications-allowed', 'true');
      expect(footer).toHaveAttribute('data-invites-allowed', 'true');
    });

    it('reports non-admins and monetization ineligibility to the footer', () => {
      vi.mocked(canMonetize).mockReturnValue(false);
      vi.mocked(useUserTenants).mockReturnValue({ userTenants: undefined } as any);
      render(<AppSidebar />);
      const footer = screen.getByTestId('sidebar-footer');
      expect(footer).toHaveAttribute('data-is-admin', 'false');
      expect(footer).toHaveAttribute('data-enable-monetization', 'false');
    });

    it('routes the notifications action to the notifications page', () => {
      render(<AppSidebar />);
      fireEvent.click(screen.getByText('footer-notifications'));
      expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/notifications');
    });

    it('opens and closes the invite dialog from the invites action', () => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('invite-dialog')).not.toBeInTheDocument();
      fireEvent.click(screen.getByText('footer-invites'));
      const invite = screen.getByTestId('invite-dialog');
      expect(invite).toHaveAttribute('data-tenant', 'test-tenant');
      fireEvent.click(screen.getByText('Close invite'));
      expect(screen.queryByTestId('invite-dialog')).not.toBeInTheDocument();
    });

    it.each([
      ['management', 'footer-management'],
      ['api', 'footer-api'],
      ['secrets', 'footer-secrets'],
      ['monetization', 'footer-monetization'],
      ['advanced', 'footer-advanced'],
    ])('opens the account sheet on the %s tab', (tab, buttonLabel) => {
      render(<AppSidebar />);
      expect(screen.queryByTestId('account-sheet')).not.toBeInTheDocument();
      fireEvent.click(screen.getByText(buttonLabel));
      expect(screen.getByTestId('account-sheet')).toHaveAttribute('data-tab', tab);
    });

    it("gives the account sheet the help centre link for the API page's Help link", () => {
      render(<AppSidebar />);
      fireEvent.click(screen.getByText('footer-api'));
      expect(screen.getByTestId('account-sheet')).toHaveAttribute(
        'data-help-url',
        'https://ibl.ai/support',
      );
    });

    it.each([true, false])(
      "gives the account sheet the platform's RBAC setting (RBAC on: %s)",
      (rbacOn) => {
        vi.mocked(config.settings.enableRBAC).mockReturnValue(rbacOn);
        render(<AppSidebar />);
        fireEvent.click(screen.getByText('footer-api'));
        expect(screen.getByTestId('account-sheet')).toHaveAttribute(
          'data-enable-rbac',
          String(rbacOn),
        );
      },
    );

    it('closes the account sheet and can open the invite dialog from it', () => {
      render(<AppSidebar />);
      fireEvent.click(screen.getByText('footer-management'));
      fireEvent.click(screen.getByText('Invite from sheet'));
      expect(screen.getByTestId('invite-dialog')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Close account sheet'));
      expect(screen.queryByTestId('account-sheet')).not.toBeInTheDocument();
    });
  });

  it('handles a null username by passing empty strings downstream', () => {
    vi.mocked(getUserName).mockReturnValue(null as any);
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('footer-management'));
    expect(screen.getByTestId('account-sheet')).toHaveAttribute('data-username', '');
  });
});

/**
 * The SDK's credits flows send an admin to Billing by putting
 * `profileTab=billing` in the URL (`openBillingTab` in web-utils), the way the
 * OS app already opens its profile on that tab.
 */
describe('AppSidebar — Billing by URL', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/platform/test-tenant/home';
    mockSearch = 'profileTab=billing';
    vi.mocked(isLoggedIn).mockReturnValue(true);
  });

  it('opens the profile modal on Billing when the URL asks for it', () => {
    render(<AppSidebar />);
    expect(screen.getByTestId('profile-modal')).toHaveAttribute('data-tab', 'billing');
    expect(screen.getByTestId('profile-modal')).toHaveAttribute(
      'data-certificate-url',
      `${window.location.origin}/certificates/a%201`,
    );
  });

  it('drops profileTab from the URL when that modal closes', () => {
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('Close profile'));
    expect(screen.queryByTestId('profile-modal')).not.toBeInTheDocument();
    expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/home', { scroll: false });
  });

  it('keeps the other query params when it drops profileTab', () => {
    mockSearch = 'content=courses&profileTab=billing';
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('Close profile'));
    expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/home?content=courses', {
      scroll: false,
    });
  });

  it('leaves the URL alone when a profile opened from the rail closes', () => {
    mockSearch = '';
    render(<AppSidebar />);
    fireEvent.click(expandedRow('skills'));
    fireEvent.click(screen.getByText('Close profile'));
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

/**
 * A free-trial user (the SDK gate's own predicate: a non-admin on the main or
 * an advertising tenant with billing on) sees the whole admin cluster, as on
 * OS; every entry runs through `executeWithTrialCheck`, which opens the plan
 * picker instead of the action. The stubbed gate returns null to stand in for
 * "the picker opened".
 */
describe('AppSidebar — free-trial gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/platform/test-tenant/home';
    mockSearch = '';
    mockRbacPermissions = [];
    mockLearnerMode.isInstructorMode = true;
    mockGetVisibleAnalyticsTabs.mockReturnValue(ALL_TABS);
    vi.mocked(isLoggedIn).mockReturnValue(true);
    vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
      data: { is_platform_admin: false, is_department_admin: false },
    } as any);
    mockTrialGate.current = true;
    mockExecuteWithTrialCheck.mockImplementation(() => null);
  });

  afterEach(() => {
    mockTrialGate.current = false;
    mockExecuteWithTrialCheck.mockImplementation((action: () => unknown) => action());
  });

  it('asks the SDK footer for the trial-gated admin cluster', () => {
    render(<AppSidebar />);
    expect(screen.getByTestId('sidebar-footer')).toHaveAttribute('data-show-trial-gated', 'true');
  });

  it('shows Studio, Certificates and Analytics to a trial user who is not an admin', () => {
    render(<AppSidebar />);
    expect(screen.getByTestId('section-studio')).toBeInTheDocument();
    expect(screen.getByTestId('section-certificates')).toBeInTheDocument();
    expect(screen.getByTestId('section-analytics')).toBeInTheDocument();
    expect(screen.queryByTestId('menu-analytics')).not.toBeInTheDocument();
  });

  it('routes Certificates through the gate instead of navigating', () => {
    render(<AppSidebar />);
    fireEvent.click(expandedRow('certificates'));
    expect(mockExecuteWithTrialCheck).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('navigates to Certificates once the gate lets the action through', () => {
    mockExecuteWithTrialCheck.mockImplementation((action: () => unknown) => action());
    render(<AppSidebar />);
    fireEvent.click(expandedRow('certificates'));
    expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/certificates');
  });

  it('routes a footer admin action through the gate instead of opening the sheet', () => {
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('footer-management'));
    expect(mockExecuteWithTrialCheck).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('account-sheet')).not.toBeInTheDocument();
  });

  it('routes Invites through the gate too', () => {
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('footer-invites'));
    expect(mockExecuteWithTrialCheck).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('invite-dialog')).not.toBeInTheDocument();
  });

  it('routes Studio through the gate instead of navigating', () => {
    render(<AppSidebar />);
    fireEvent.click(expandedRow('studio'));
    expect(mockExecuteWithTrialCheck).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens the native Studio page once the gate lets a trial user through', () => {
    mockExecuteWithTrialCheck.mockImplementation((action: () => unknown) => action());
    render(<AppSidebar />);
    fireEvent.click(expandedRow('studio'));
    expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/studio');
  });

  it('routes Analytics through the gate instead of navigating', () => {
    render(<AppSidebar />);
    fireEvent.click(expandedRow('analytics'));
    expect(mockExecuteWithTrialCheck).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('leaves Notifications ungated', () => {
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('footer-notifications'));
    expect(mockExecuteWithTrialCheck).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/notifications');
  });

  it('shows nothing extra to a plain learner the gate does not cover', () => {
    mockTrialGate.current = false;
    render(<AppSidebar />);
    expect(screen.getByTestId('sidebar-footer')).toHaveAttribute('data-show-trial-gated', 'false');
    expect(screen.queryByTestId('section-studio')).not.toBeInTheDocument();
    expect(screen.queryByTestId('section-certificates')).not.toBeInTheDocument();
    expect(screen.queryByTestId('section-analytics')).not.toBeInTheDocument();
  });

  it('lets a real admin run the action when the gate passes it through', () => {
    mockTrialGate.current = false;
    mockExecuteWithTrialCheck.mockImplementation((action: () => unknown) => action());
    vi.mocked(useGetDepartmentMemberCheckQuery).mockReturnValue({
      data: { is_platform_admin: true, is_department_admin: false },
    } as any);
    render(<AppSidebar />);
    fireEvent.click(screen.getByText('footer-management'));
    expect(screen.getByTestId('account-sheet')).toHaveAttribute('data-tab', 'management');
  });
});

'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Award,
  ClipboardList,
  Compass,
  FileBadge,
  GraduationCap,
  Home,
  Layers,
  LineChart,
  PencilRuler,
  Route,
  Sparkles,
} from 'lucide-react';
import { InviteUserDialog } from '@iblai/iblai-js/web-containers';
import {
  PLATFORM_SIDEBAR_NAV_MUTED,
  PlatformAccountSheet,
  PlatformSidebar,
  PlatformSidebarCollapsedLabelFlyout,
  UserProfileModal,
} from '@iblai/iblai-js/web-containers/next';
import type {
  PlatformAccountTab,
  PlatformSidebarFooterActionId,
  PlatformSidebarMenu,
  PlatformSidebarNavIcon,
  PlatformSidebarSectionConfig,
} from '@iblai/iblai-js/web-containers/next';
import {
  getVisibleAnalyticsTabs,
  isLoggedIn,
  Tenant,
  useShowFreeTrialDialog,
  useTenantMetadata,
  type AnalyticsTab,
} from '@iblai/iblai-js/web-utils';

import { cn } from '@/lib/utils';
import { config } from '@/lib/config';
import { Logo } from '@/components/logo';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { useAppSelector } from '@/lib/hooks';
import { selectRbacPermissions } from '@/features/rbac';
import { checkRbacPermission } from '@/hoc';
import { WATCHER_RBAC_RESOURCE } from '@/utils/course-content-mode';
import { getUserEmail, getUserName, onAccountDeleted } from '@/utils/helpers';
import { isDiscoverEnabled } from '@/utils/discover-visibility';
import { studioBasePath } from '@/utils/studio';
import { TOUR_TARGET } from '@/components/product-tour/tour-targets';
import { useLearnerMode } from '@/hooks/use-learner-mode';
import { canMonetize, useCurrentTenant, useUserTenants } from '@/utils/localstorage';
import { publicCertificateUrl } from '@/utils/certificates';

type SidebarOpenSection = 'analytics';

/** Profile tabs the sidebar opens the whole profile modal on. Credentials and
 * Skills are sub-tabs of its Education tab; Billing is reached by URL. */
type ProfileShortcutTab = 'gradebook' | 'credentials' | 'skills' | 'billing';

/**
 * A flat (no sub-menu) top-level nav row, styled to match the SDK's
 * `PlatformSidebarNavSection` trigger. Renders an icon button with a
 * label flyout in the collapsed rail, and a full-width row when
 * expanded. `href` navigates (external http(s) URLs open a new tab);
 * `onClick` runs instead of navigating (e.g. opens a dialog).
 */
function FlatNavRow({
  collapsed,
  icon: Icon,
  label,
  href,
  exact,
  activeOverride,
  onClick,
  onAfterNav,
  tourId,
}: {
  collapsed: boolean;
  icon: PlatformSidebarNavIcon;
  label: string;
  href?: string;
  /** Only mark active on an exact path match (e.g. `/profile` shouldn't
   * light up on `/profile/skills`). */
  exact?: boolean;
  /** Overrides the pathname-derived active state (e.g. catalog items
   * distinguished by query params on the same route). */
  activeOverride?: boolean;
  onClick?: () => void;
  onAfterNav?: () => void;
  /** Marks the row as a product-tour target (`data-tour`). */
  tourId?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const isExternal = !!href && /^https?:\/\//i.test(href);
  const active = React.useMemo(() => {
    if (activeOverride !== undefined) return activeOverride;
    if (!href || isExternal || !pathname) return false;
    const normalizedHref = (href.split('?')[0] ?? '').replace(/\/$/, '');
    const normalizedPath = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    if (exact) return normalizedPath === normalizedHref;
    return normalizedPath === normalizedHref || normalizedPath.startsWith(`${normalizedHref}/`);
  }, [href, exact, activeOverride, isExternal, pathname]);

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (href) {
      if (isExternal) {
        window.open(href, '_blank', 'noopener,noreferrer');
      } else {
        router.push(href);
      }
    }
    onAfterNav?.();
  };

  if (collapsed) {
    return (
      <PlatformSidebarCollapsedLabelFlyout label={label}>
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            'text-foreground inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] transition-colors outline-none hover:bg-[#f0f0f0] focus-visible:ring-2 focus-visible:ring-[#c4c4c8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa]',
            active && 'bg-[#eef6fc]',
          )}
          aria-label={label}
          data-tour={tourId}
        >
          <Icon
            className="size-4 shrink-0"
            style={{ color: active ? '#1e40af' : PLATFORM_SIDEBAR_NAV_MUTED }}
            strokeWidth={1.5}
          />
        </button>
      </PlatformSidebarCollapsedLabelFlyout>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex h-9 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-[14px] font-normal transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#cfe8fa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa]',
        active ? 'bg-[#eef6fc] text-[#1e40af]' : 'text-[#5f5f61] hover:bg-[#f4f4f4]',
      )}
      data-tour={tourId}
    >
      <Icon
        className="size-4 shrink-0"
        style={{ color: active ? '#1e40af' : PLATFORM_SIDEBAR_NAV_MUTED }}
        strokeWidth={1.5}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

/**
 * SkillsAI sidebar built on the cross-SPA `PlatformSidebar` shell.
 *
 * The shell owns the invariant chrome (logo slot, collapse rail,
 * single-open accordion, and the footer cluster + its RBAC/admin
 * visibility rules). This wrapper supplies the SkillsAI-specific
 * variable content: Courses / Programs / Pathways / Discover links,
 * then the Analytics menu and Studio.
 */
export function AppSidebar() {
  const router = useRouter();
  const tenant = useTenantParam();
  const username = getUserName();
  const userEmail = getUserEmail();

  const { currentTenant } = useCurrentTenant();
  const { userTenants } = useUserTenants();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const { data: departmentMemberCheck } = useGetDepartmentMemberCheckQuery(
    { platform_key: tenant },
    { skip: !tenant },
  );
  const { metadata } = useTenantMetadata({ org: tenant });

  const [accountTab, setAccountTab] = React.useState<PlatformAccountTab | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [profileTab, setProfileTab] = React.useState<ProfileShortcutTab | null>(null);
  const [openSection, setOpenSection] = React.useState<SidebarOpenSection | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onboardingBasePath = window.location.origin + `/platform/${tenant}`;

  // Force-open the Analytics accordion when deep-linked into it.
  React.useEffect(() => {
    if (pathname?.includes('/analytics')) setOpenSection('analytics');
  }, [pathname]);

  // The SDK's credits flows send an admin to Billing by putting
  // `profileTab=billing` in the URL (`openBillingTab` in web-utils).
  const profileTabParam = searchParams?.get('profileTab');
  React.useEffect(() => {
    if (profileTabParam === 'billing') setProfileTab('billing');
  }, [profileTabParam]);

  const closeProfile = () => {
    setProfileTab(null);
    if (!searchParams?.has('profileTab')) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('profileTab');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const isPlatformAdmin = !!departmentMemberCheck?.is_platform_admin;
  // An admin previewing the learner view (navbar User/Admin switch) loses
  // every staff entry point, as a plain learner would.
  const { isInstructorMode } = useLearnerMode();
  const isLiveAdmin = isPlatformAdmin && isInstructorMode;

  // A free-trial user sees the whole admin cluster, as on OS, and every entry
  // opens the plan picker instead of the real action. The gate's own predicate
  // decides who that is, so an entry only shows when clicking it will open the
  // picker; everyone else keeps the admin gating below.
  const { executeWithTrialCheck, isNewlyUserOnPreFreeOrAdvertisingMode } = useShowFreeTrialDialog();
  const showTrialGatedAdminMenu = !!isNewlyUserOnPreFreeOrAdvertisingMode(true);
  const runAdminAction = React.useCallback(
    (action: () => void) => executeWithTrialCheck(action),
    [executeWithTrialCheck],
  );

  // Discover follows the same gate as the nav-bar: the config flag
  // supersedes the tenant's `enable_discover_page` metadata.
  const discoverEnabled = isDiscoverEnabled({
    hideDiscoverTab: config.settings.hideDiscoverTab(),
    enableDiscoverPage: metadata?.enable_discover_page,
  });

  // Studio is config-flag gated and admin-only; it opens the native Studio
  // pages rather than the Studio host.
  const studioAllowed =
    isInstructorMode &&
    config.settings.studioHeaderMenuEnabled() &&
    (departmentMemberCheck?.is_platform_admin || departmentMemberCheck?.is_department_admin);

  // Certificates are managed by platform and department admins, like Studio.
  const certificatesAllowed =
    isInstructorMode &&
    (departmentMemberCheck?.is_platform_admin || departmentMemberCheck?.is_department_admin);
  const certificatesPath = `/platform/${tenant}/certificates`;

  const analyticsMenu = React.useMemo<PlatformSidebarMenu>(() => {
    const base = `/platform/${tenant}/analytics`;
    // Each row is tagged with the analytics tab it opens so the list can be
    // narrowed to what this viewer may reach. A pure watcher (holds
    // `/watchedgroups/#list`, not a tenant admin) gets Courses, Programs and
    // Data Reports only; everyone else keeps the full list, as before.
    const visibleTabs = getVisibleAnalyticsTabs(rbacPermissions, currentTenant);
    const rows: ReadonlyArray<{ tab: AnalyticsTab; item: PlatformSidebarMenu['items'][number] }> = [
      { tab: '', item: { id: 'analytics-overview', label: 'Overview', href: base, exact: true } },
      { tab: 'users', item: { id: 'analytics-users', label: 'Users', href: `${base}/users` } },
      {
        tab: 'courses',
        item: { id: 'analytics-courses', label: 'Courses', href: `${base}/courses` },
      },
      {
        tab: 'programs',
        item: { id: 'analytics-programs', label: 'Programs', href: `${base}/programs` },
      },
      { tab: 'topics', item: { id: 'analytics-topics', label: 'Topics', href: `${base}/topics` } },
      {
        tab: 'transcripts',
        item: { id: 'analytics-transcripts', label: 'Transcripts', href: `${base}/transcripts` },
      },
      {
        tab: 'memory',
        item: { id: 'analytics-memory', label: 'Memory', href: `${base}/memory` },
      },
      {
        tab: 'financial',
        item: { id: 'analytics-costs', label: 'Costs', href: `${base}/financial` },
      },
      { tab: 'audit', item: { id: 'analytics-audit', label: 'Audit', href: `${base}/audit` } },
      {
        tab: 'reports',
        item: { id: 'analytics-reports', label: 'Data Reports', href: `${base}/reports` },
      },
    ];

    return {
      id: 'analytics',
      label: 'Analytics',
      icon: LineChart,
      items: rows.filter(({ tab }) => visibleTabs.includes(tab)).map(({ item }) => item),
    };
  }, [tenant, rbacPermissions, currentTenant]);

  // Analytics is visible to users with the RBAC permission OR watchers
  // (same rule main applied to the old navbar's AI Analytics link).
  const analyticsAllowed =
    isInstructorMode &&
    config.settings.aiAnalyticsHeaderMenuEnabled() &&
    (checkRbacPermission(rbacPermissions, `/platforms/${tenant}/#can_view_analytics`) ||
      checkRbacPermission(rbacPermissions, WATCHER_RBAC_RESOURCE));

  // Catalog context — Courses / Programs / Pathways / Discover all live on
  // the centralized catalog page and are told apart by query params.
  const onCatalogPage = !!pathname?.split('?')[0]?.match(/\/discover\/?$/);
  const catalogEnrolled = searchParams?.get('enrolled') === 'true';
  const catalogContent = searchParams?.get('content') ?? '';
  const catalogBase = `/platform/${tenant}/discover`;

  const sections = React.useMemo<PlatformSidebarSectionConfig[]>(() => {
    const flat = (
      id: string,
      icon: PlatformSidebarNavIcon,
      label: string,
      href: string,
      opts?: {
        exact?: boolean;
        activeOverride?: boolean;
        tourId?: string;
        /** Runs instead of navigating (a trial-gated entry). */
        onClick?: () => void;
      },
    ): PlatformSidebarSectionConfig => ({
      type: 'custom',
      id,
      render: (ctx) => (
        <FlatNavRow
          collapsed={ctx.collapsed}
          icon={icon}
          label={label}
          href={href}
          exact={opts?.exact}
          activeOverride={opts?.activeOverride}
          tourId={opts?.tourId}
          onClick={opts?.onClick}
          onAfterNav={ctx.onAfterNav}
        />
      ),
    });

    // Profile rows: open the profile modal on that tab instead of routing.
    const profileRow = (
      id: ProfileShortcutTab,
      icon: PlatformSidebarNavIcon,
      label: string,
    ): PlatformSidebarSectionConfig => ({
      type: 'custom',
      id,
      render: (ctx) => (
        <FlatNavRow
          collapsed={ctx.collapsed}
          icon={icon}
          label={label}
          onClick={() => setProfileTab(id)}
          onAfterNav={ctx.onAfterNav}
        />
      ),
    });

    // Courses / Programs / Pathways deep-link the centralized catalog with
    // the user's enrollments pre-filtered; Discover is the same page with
    // no enrollment filter.
    const catalogItem = (
      id: string,
      icon: PlatformSidebarNavIcon,
      label: string,
      content: string,
    ) =>
      flat(id, icon, label, `${catalogBase}?content=${content}&enrolled=true`, {
        activeOverride: onCatalogPage && catalogEnrolled && catalogContent === content,
      });

    const list: PlatformSidebarSectionConfig[] = [
      flat('home', Home, 'Home', `/platform/${tenant}/home`),
      catalogItem('courses', GraduationCap, 'Courses', 'courses'),
      catalogItem('programs', Layers, 'Programs', 'programs'),
      catalogItem('pathways', Route, 'Pathways', 'pathways'),
    ];
    if (discoverEnabled) {
      list.push(
        flat('discover', Compass, 'Discover', catalogBase, {
          activeOverride: onCatalogPage && !catalogEnrolled,
          tourId: TOUR_TARGET.discover,
        }),
      );
    }
    list.push({ type: 'divider', id: 'library-divider' });
    if (studioAllowed) {
      list.push(
        flat('studio', PencilRuler, 'Studio', studioBasePath(tenant), {
          tourId: TOUR_TARGET.studio,
        }),
      );
    } else if (showTrialGatedAdminMenu) {
      list.push(
        flat('studio', PencilRuler, 'Studio', studioBasePath(tenant), {
          onClick: () => runAdminAction(() => router.push(studioBasePath(tenant))),
        }),
      );
    }
    if (certificatesAllowed) {
      list.push(
        flat('certificates', FileBadge, 'Certificates', certificatesPath, {
          tourId: TOUR_TARGET.certificates,
        }),
      );
    } else if (showTrialGatedAdminMenu) {
      list.push(
        flat('certificates', FileBadge, 'Certificates', certificatesPath, {
          onClick: () => runAdminAction(() => router.push(certificatesPath)),
        }),
      );
    }
    if (analyticsAllowed) {
      list.push({ type: 'menu', menu: analyticsMenu });
    } else if (showTrialGatedAdminMenu) {
      const base = `/platform/${tenant}/analytics`;
      list.push(
        flat('analytics', analyticsMenu.icon, analyticsMenu.label, base, {
          onClick: () => runAdminAction(() => router.push(base)),
        }),
      );
    }
    list.push(profileRow('gradebook', ClipboardList, 'Gradebook'));
    list.push(profileRow('credentials', Award, 'Credentials'));
    list.push(profileRow('skills', Sparkles, 'Skills'));
    return list;
  }, [
    tenant,
    discoverEnabled,
    analyticsAllowed,
    analyticsMenu,
    studioAllowed,
    certificatesAllowed,
    certificatesPath,
    showTrialGatedAdminMenu,
    runAdminAction,
    router,
    catalogBase,
    onCatalogPage,
    catalogEnrolled,
    catalogContent,
  ]);

  const handleFooterAction = React.useCallback(
    (actionId: PlatformSidebarFooterActionId) => {
      switch (actionId) {
        case 'notifications':
          router.push(`/platform/${tenant}/notifications`);
          return;
        case 'invites':
          runAdminAction(() => setInviteOpen(true));
          return;
        case 'management':
        case 'api':
        case 'secrets':
        case 'monetization':
        case 'advanced':
          runAdminAction(() => setAccountTab(actionId));
          return;
      }
    },
    [router, tenant, runAdminAction],
  );

  if (!isLoggedIn()) return null;

  return (
    <>
      <PlatformSidebar
        logo={
          <Link href={`/platform/${tenant}/home`} aria-label="Home">
            <Logo className="h-9 w-auto max-w-full object-contain" />
          </Link>
        }
        primaryAction={null}
        sections={sections}
        openSectionId={openSection}
        onOpenSectionChange={(id) => setOpenSection(id as SidebarOpenSection | null)}
        footer={{
          // Notifications are shown to every logged-in user (as before); the
          // admin cluster is narrowed by the SDK's per-item RBAC checks.
          isAdmin: isPlatformAdmin,
          isLiveAdmin,
          showTrialGatedAdminMenu,
          enableRbac: config.settings.enableRBAC(),
          rbacPermissions,
          tenantKey: tenant,
          currentTenant: {
            key: currentTenant?.key,
            // Feed the SDK's monetization gate SkillsAI's own eligibility
            // (`canMonetize` spans the user's tenants); the SDK still
            // applies the `#can_sell_items` RBAC check on top.
            enable_monetization: canMonetize(
              currentTenant as Tenant,
              (userTenants ?? []) as Tenant[],
            ),
          },
          notificationsAllowed: true,
          invitesUserTypeAllowed: true,
          onAction: handleFooterAction,
        }}
      />

      <PlatformAccountSheet
        tab={accountTab}
        onClose={() => setAccountTab(null)}
        tenantKey={tenant}
        username={username ?? ''}
        email={userEmail}
        onInviteClick={() => setInviteOpen(true)}
        mainPlatformKey={config.settings.mainPlatformKey()}
        authUrl={config.urls.auth()}
        currentSpa={config.settings.appName() || 'skills'}
        platformBaseDomain={config.settings.platformBaseDomain()}
        showGradebookTab={true}
        onboardingBasePath={onboardingBasePath}
        enableRbac={config.settings.enableRBAC()}
        rbacPermissions={rbacPermissions}
        helpUrl={config.settings.helpCenterUrl() || undefined}
      />

      {inviteOpen && (
        <InviteUserDialog
          tenant={tenant}
          isOpen={inviteOpen}
          onClose={() => setInviteOpen(false)}
          enableCatalogInvite
          hasManageUsersPermission
        />
      )}

      {/* Gradebook / Credentials / Skills open the whole profile modal on
          that tab (Credentials and Skills are Education sub-tabs), so the
          rest of the profile stays one click away. */}
      {profileTab && (
        <UserProfileModal
          key={profileTab}
          isOpen
          onClose={closeProfile}
          params={{ tenantKey: tenant, isAdmin: !!currentTenant?.is_admin }}
          email={userEmail}
          mainPlatformKey={config.settings.mainPlatformKey()}
          tenants={(userTenants ?? []) as Tenant[]}
          targetTab={profileTab}
          currentSPA={config.settings.appName() || 'skills'}
          authURL={config.urls.auth()}
          showMentorAIDisplayCheckbox
          showLeaderboardDisplayCheckbox
          showGradebookTab
          useGravatarPicFallback={config.settings.enableGravatarOnProfilePic() !== 'false'}
          onAccountDeleted={() => onAccountDeleted()}
          enableMemoryTab
          certificateUrl={publicCertificateUrl}
        />
      )}
    </>
  );
}

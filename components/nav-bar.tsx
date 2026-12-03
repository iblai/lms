'use client';
import Link from 'next/link';
import { Info, Menu } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMediaQuery } from 'react-responsive';

import { UserProfileButton } from './header/profile/user-profile-button';
import {
  getUserEmail,
  getUserName,
  parseMarkdownLinks,
  redirectToAuthSpaJoinTenant,
} from '@/utils/helpers';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { PlatformNavbar } from '@iblai/iblai-js/web-containers';
import { useSidebar } from '@iblai/iblai-js/web-containers/next';
import { isLoggedIn, useTenantMetadata, useUserIsOnTrial } from '@iblai/iblai-js/web-utils';
import { useGetPersonnalizedSearchQuery } from '@iblai/iblai-js/data-layer';
import { useCurrentTenant } from '@/utils/localstorage';

import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { useCourseMetadata } from '@/hooks/courses/use-course-metadata';
import {
  useGetUserCatalogPathwaysQuery,
  useGetUserEnrolledProgramsQuery,
} from '@/services/catalog';
import { config } from '@/lib/config';
import { useGetCredentialQuery, useGetPublicCertificateQuery } from '@/services/credentials';
import { certificateSeoText, credentialTypeLabel } from '@/utils/certificates';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
// Parked with the onboarding flow switch below (see `onboardingFlowSwitch`).
// import { Label } from '@/components/ui/label';
// import { Switch } from '@/components/ui/switch';
import {
  NAVBAR_COURSE_CONTROLS_ID,
  NAVBAR_ONBOARDING_HEADER_ID,
  // ONBOARDING_ADMIN_FLOW,
  // ONBOARDING_FLOW_PARAM,
  // ONBOARDING_USER_FLOW,
} from '@/constants/global';
// import { resolveOnboardingFlow } from '@/lib/onboarding-flow';
import { isDiscoverEnabled } from '@/utils/discover-visibility';
import { TOUR_TARGET } from '@/components/product-tour/tour-targets';
import { LearnerModeSwitch } from '@/components/header/learner-mode-switch';
import { useLearnerMode } from '@/hooks/use-learner-mode';
import { useIsomorphicLayoutEffect } from '@/hooks/localstorage/use-isomorphic-layout-effect';
// import { useIsAdmin } from '@/utils/localstorage';

/** Shared navbar page-title rendering (course / program / catalog). */
const NavbarTitle = forwardRef<
  HTMLHeadingElement,
  { label: string; className?: string; style?: React.CSSProperties; title?: string }
>(function NavbarTitle({ label, className, style, title }, ref) {
  return (
    <h1
      ref={ref}
      // Smaller below the app's tablet cutoff so more of a long title fits
      // beside the hamburger, bell and avatar.
      className={`truncate text-base font-medium text-[var(--navbar-text)] md:text-xl ${className ?? ''}`}
      style={style}
      title={title}
      data-testid="navbar-page-title"
    >
      {label}
    </h1>
  );
});

/**
 * Current course title — shown in the navbar's left cluster on the
 * course ABOUT page (`/courses/<id>`) and the course DETAIL pages
 * (`/course-content/<id>/…`). Resolves the name from the course
 * metadata endpoint (cached per course, works for un-enrolled courses
 * too), falling back to a label derived from the course id.
 */
function CourseTitle() {
  const pathname = usePathname();
  // Tablet/desktop per the app's mobile cutoff (see e.g. the course layout's
  // isMobile check).
  const isTabletUp = useMediaQuery({ minWidth: 769 });

  const match = pathname?.match(/\/(courses|course-content)\/([^/]+)(\/.*)?$/);
  const courseId = match?.[2] ? decodeURIComponent(match[2]) : undefined;
  const isCourseContentPage = match?.[1] === 'course-content';

  const { handleFetchCourseMetaData } = useCourseMetadata();
  const [title, setTitle] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!courseId) return;
    let cancelled = false;
    setTitle(undefined);
    handleFetchCourseMetaData(courseId).then((courseMetaData) => {
      // The hook resolves to {} when the metadata request fails.
      if (!cancelled) {
        const meta = courseMetaData as { display_name?: string; title?: string } | undefined;
        setTitle(meta?.display_name || meta?.title);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  // Render nothing until the metadata resolves — a label derived from the
  // course id reads as noise, so an empty slot is preferable.
  if (!courseId || !title) return null;

  // Course-content pages nudge the title left on tablet/desktop to line up
  // with the content below. Inline style + media-query hook rather than a
  // Tailwind utility.
  return (
    <TruncatableNavbarTitle
      label={title}
      style={isCourseContentPage && isTabletUp ? { marginLeft: -11 } : undefined}
    />
  );
}

function useIsTruncated<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  // Layout effect so the first paint already has the ⓘ in place, instead of
  // the title re-truncating a frame later when the button mounts.
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 1px tolerance: scrollWidth and clientWidth round independently, so a
    // title that exactly fits can read as 1px over.
    const measure = () => setIsTruncated(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  return { ref, isTruncated };
}

/**
 * Navbar title that, once ellipsized, exposes an info button revealing the
 * full label in a popover. A click-driven popover rather than a hover
 * tooltip so it also works on touch screens, where truncation is most common.
 */
function TruncatableNavbarTitle({ label, style }: { label: string; style?: React.CSSProperties }) {
  const { ref, isTruncated } = useIsTruncated<HTMLHeadingElement>(label);

  return (
    <div className="flex min-w-0 items-center gap-1">
      <NavbarTitle
        ref={ref}
        label={label}
        className="min-w-0"
        style={style}
        title={isTruncated ? label : undefined}
      />
      {isTruncated && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Show full title"
              data-testid="navbar-page-title-info"
              className="shrink-0 rounded-full p-1 text-[var(--navbar-text)] opacity-70 hover:bg-[var(--navbar-hover-bg)] hover:opacity-100 focus:ring-2 focus:ring-[var(--primary)] focus:outline-none"
            >
              <Info className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            collisionPadding={16}
            aria-label="Full page title"
            className="w-auto border-0 p-3 text-sm font-medium whitespace-normal shadow-lg"
            style={{ maxWidth: 'min(28rem, calc(100vw - 32px))', overflowWrap: 'anywhere' }}
            data-testid="navbar-page-title-full"
          >
            {label}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

/**
 * Current program title — shown in the navbar's left cluster on the
 * program detail page (`/programs/<id>`). Resolves the name from the
 * learner's program enrollments, then from the catalog search the page
 * itself runs (admins browsing a program they aren't enrolled in), and
 * only falls back to the raw program id while neither has answered.
 */
function ProgramTitle({ tenant }: { tenant: string }) {
  const pathname = usePathname();
  const username = getUserName();

  const match = pathname?.match(/\/programs\/([^/]+)/);
  const programId = match?.[1] ? decodeURIComponent(match[1]) : undefined;

  const { data, isFetching: isFetchingEnrollments } = useGetUserEnrolledProgramsQuery(
    { username: username ?? '', platform_key: tenant },
    { skip: !programId || !username },
  );
  const enrolledName = (data ?? []).find((program) => program.program_id === programId)?.name;

  // Same arguments as the program page's own lookup, so this shares its cache entry.
  const { data: search } = useGetPersonnalizedSearchQuery(
    [{ username, content: ['programs'], programId, returnItems: true, tenant }],
    { skip: !programId || !username || isFetchingEnrollments || !!enrolledName },
  );

  if (!programId) return null;

  const result = search?.results?.[0];
  const label = enrolledName || result?.data?.name || result?.name || programId;

  return <TruncatableNavbarTitle label={label} />;
}

/**
 * Current pathway title — shown in the navbar's left cluster on the
 * pathway detail page (`/pathways/<uuid>`). Resolves the name from the
 * user's catalog pathways, falling back to a generic label (the raw
 * uuid would be noise).
 */
function PathwayTitle({ tenant }: { tenant: string }) {
  const pathname = usePathname();
  const username = getUserName();

  const match = pathname?.match(/\/pathways\/([^/]+)/);
  const pathwayId = match?.[1] ? decodeURIComponent(match[1]) : undefined;

  const { data } = useGetUserCatalogPathwaysQuery(
    { username: username ?? '', platform_key: tenant },
    { skip: !pathwayId || !username },
  );

  if (!pathwayId) return null;

  const current = (data ?? []).find((pathway) => pathway.pathway_uuid === pathwayId);
  const label = current?.name || 'Pathway';

  return <TruncatableNavbarTitle label={label} />;
}

/** Navbar page heading with a subtitle line under the title. */
function NavbarHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="min-w-0" data-testid="navbar-page-heading">
      <h1
        className="truncate text-base font-medium text-[var(--navbar-text)] md:text-xl"
        title={title}
        data-testid="navbar-page-title"
      >
        {title}
      </h1>
      {subtitle ? (
        <p
          className="truncate text-xs text-[var(--navbar-text)] opacity-60 md:text-sm"
          data-testid="navbar-page-subtitle"
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Heading on the certificates pages: the section on the list, the
 * certificate's own name on a certificate (read from the same cached query
 * the page uses, so it costs no extra request).
 */
function CertificatesTitle({ tenant }: { tenant: string }) {
  const pathname = usePathname();
  const username = getUserName() ?? '';
  const match = pathname?.match(/\/certificates\/([^/]+)\/?$/);
  const entityId = match?.[1] ? decodeURIComponent(match[1]) : undefined;
  const { data: credential } = useGetCredentialQuery(
    { org: tenant, username, entityId: entityId ?? '' },
    { skip: !entityId || !username },
  );

  if (!entityId) {
    return (
      <NavbarHeading
        title="Certificates"
        subtitle="Define the certificates your courses and programs award, then issue or revoke them."
      />
    );
  }
  if (!credential) return null;
  const subtitle = [
    credentialTypeLabel(credential.credentialType),
    credential.issuerDetails?.name && `Issued by ${credential.issuerDetails.name}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return <NavbarHeading title={credential.name} subtitle={subtitle} />;
}

/** An issued certificate viewed inside the app: what it is, and whose it is. */
function IssuedCertificateTitle() {
  const pathname = usePathname();
  const match = pathname?.match(/\/credentials\/([^/]+)\/?$/);
  const entityId = match?.[1] ? decodeURIComponent(match[1]) : '';
  const { data } = useGetPublicCertificateQuery(entityId, { skip: !entityId });
  if (!data) return null;
  const { recipient, certificateTitle, issuedOn } = certificateSeoText(data);
  const subtitle = recipient
    ? `Issued to ${recipient}${issuedOn ? ` on ${issuedOn}` : ''}`
    : issuedOn
      ? `Issued on ${issuedOn}`
      : undefined;
  return <NavbarHeading title={certificateTitle} subtitle={subtitle} />;
}

/**
 * SkillsAI top navigation, built on the cross-SPA `PlatformNavbar`
 * shell. The shell owns the invariant right cluster (search box,
 * notification bell, profile dropdown slot, anonymous Log in / Sign up);
 * this wrapper supplies the SkillsAI-specific left cluster (mobile
 * sidebar toggle + the current page title — page navigation lives in
 * the PlatformSidebar now) and the right-side tenant-configured links.
 */
export function NavBar() {
  const tenant = useTenantParam();
  const isUserLoggedIn = isLoggedIn();
  const { data: departmentMemberCheck } = useGetDepartmentMemberCheckQuery({
    platform_key: tenant,
  });
  const router = useRouter();
  const pathname = usePathname();
  // const searchParams = useSearchParams();
  // const isAdmin = useIsAdmin();
  const { toggleSidebar } = useSidebar();
  const isPlatformAdmin = departmentMemberCheck?.is_platform_admin === true;
  const { isInstructorMode } = useLearnerMode();
  const { currentTenant } = useCurrentTenant();
  const userOnFreeTrial = useUserIsOnTrial();

  const { metadata } = useTenantMetadata({ org: tenant });
  // The search bar is gated like the old navbar's: by the config flag and
  // the tenant's `enable_discover_page` metadata (flag supersedes).
  const discoverEnabled = isDiscoverEnabled({
    hideDiscoverTab: config.settings.hideDiscoverTab(),
    enableDiscoverPage: metadata?.enable_discover_page,
  });
  const additionalLeftHeaderMenuItems = parseMarkdownLinks(
    config.settings.additionalLeftHeaderMenuItems(),
  );
  const additionalRightHeaderMenuItems = parseMarkdownLinks(
    config.settings.additionalRightHeaderMenuItems(),
  );

  const handleViewNotifications = useCallback(
    (notificationId?: string) => {
      router.push(`/platform/${tenant}/notifications/${notificationId ?? ''}`);
    },
    [router, tenant],
  );

  // The invariant navbar search routes to the Discover page, seeding its
  // search box via `?q=`; on Discover itself it updates the query in place.
  const handleSearchSubmit = useCallback(
    (query: string) => {
      if (pathname?.includes('/discover')) {
        const url = new URL(window.location.href);
        url.searchParams.set('q', encodeURIComponent(query));
        router.push(url.pathname + url.search);
      } else {
        router.push(`/platform/${tenant}/discover?q=${encodeURIComponent(query)}`);
      }
    },
    [pathname, router, tenant],
  );

  const isCoursePage = /\/(courses|course-content)\/[^/]+/.test(pathname ?? '');
  const isProgramPage = /\/programs\/[^/]+/.test(pathname ?? '');
  const isPathwayPage = /\/pathways\/[^/]+/.test(pathname ?? '');
  const isCatalogPage = /\/discover\/?$/.test(pathname?.split('?')[0] ?? '');
  const isNotificationsPage = /\/notifications(\/|$)/.test(pathname?.split('?')[0] ?? '');
  const isAnalyticsPage = /\/analytics(\/|$)/.test(pathname?.split('?')[0] ?? '');
  // Only the Studio home: a course inside Studio shows its own title above.
  const isStudioHomePage = /\/studio\/?$/.test(pathname?.split('?')[0] ?? '');
  const isCertificatesPage = /\/certificates(\/[^/]+)?\/?$/.test(pathname?.split('?')[0] ?? '');
  const isIssuedCertificatePage = /\/platform\/[^/]+\/credentials\/[^/]+\/?$/.test(
    pathname?.split('?')[0] ?? '',
  );
  // const isOnboardingPage = /\/onboarding\/?$/.test(pathname?.split('?')[0] ?? '');

  // Which onboarding the page is showing an admin — the member flow by default
  // when the tenant has one. The choice rides in the URL because the switch
  // lives here while the flow is rendered by the page.
  // const previewingUserOnboarding =
  //   resolveOnboardingFlow({
  //     isAdmin,
  //     flowParam: searchParams?.get(ONBOARDING_FLOW_PARAM),
  //     metadata,
  //   }) === ONBOARDING_USER_FLOW;

  // const handleOnboardingFlowChange = useCallback(
  //   (showUserFlow: boolean) => {
  //     // Always explicit: with the default depending on the tenant's setup, a
  //     // bare URL would not pin the side the admin just picked.
  //     const flow = showUserFlow ? ONBOARDING_USER_FLOW : ONBOARDING_ADMIN_FLOW;
  //     // Replace: switching flows is not a step the Back button should retrace.
  //     router.replace(`${pathname}?${ONBOARDING_FLOW_PARAM}=${flow}`);
  //   },
  //   [pathname, router],
  // );

  // VARIABLE left cluster: mobile sidebar toggle, the current course /
  // program title on their detail pages, and tenant-configured extra
  // links. The old Home / Profile / Recommended / Discover links moved
  // to the sidebar.
  const leftCluster = (
    // w-screen over-sizes the cluster so the shell's content-sized left
    // wrapper (shrinkable: min-w-0 + overflow-hidden) expands to fill all
    // space up to the invariant search bar, then both shrink back to exactly
    // that space — landing the course-controls slot at its right edge
    // directly left of the search.
    <div className="flex h-16 w-screen min-w-0 items-center overflow-hidden pl-4 sm:pl-6 md:h-20">
      {/* Mobile hamburger — opens the PlatformSidebar mobile sheet, which
          only renders for logged-in users, so hide it when logged out. */}
      {isUserLoggedIn && (
        <button
          onClick={toggleSidebar}
          className="mr-3 rounded-sm text-[var(--navbar-text)] hover:bg-[var(--navbar-hover-bg)] hover:text-[var(--navbar-hover-text)] focus:ring-2 focus:ring-[var(--primary)] focus:outline-none focus:ring-inset md:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-6 w-6" />
        </button>
      )}

      {/* Current course / program / pathway title on their detail pages.
          The course title is NOT gated on login: the course about page is
          publicly reachable, and the metadata request it resolves from falls
          back to the anonymous (noAuth) endpoint. */}
      {isCoursePage && <CourseTitle />}
      {isUserLoggedIn && isProgramPage && <ProgramTitle tenant={tenant} />}
      {isUserLoggedIn && isPathwayPage && <PathwayTitle tenant={tenant} />}

      {/* Slot the onboarding page portals the current step's heading into
          (icon + title + subtitle). Empty — and therefore zero-width — on
          every other page. */}
      <div id={NAVBAR_ONBOARDING_HEADER_ID} className="flex min-w-0 items-center" />

      {/* Static page titles (the pages themselves render no heading) */}
      {isCatalogPage && <NavbarTitle label="Explore Content" />}
      {isNotificationsPage && <NavbarTitle label="Notifications" />}
      {/* The analytics content is inset further than other pages, so the
          title gets extra left padding on tablet/desktop to line up with
          it (mobile keeps the default alignment). */}
      {isAnalyticsPage && <NavbarTitle label="Analytics" className="md:pl-3" />}
      {isStudioHomePage && <NavbarTitle label="Studio" />}
      {isUserLoggedIn && isCertificatesPage && <CertificatesTitle tenant={tenant} />}
      {isUserLoggedIn && isIssuedCertificatePage && <IssuedCertificateTitle />}

      {additionalLeftHeaderMenuItems.length > 0 && (
        <nav className="ml-2 hidden h-full items-center space-x-6 md:flex">
          {additionalLeftHeaderMenuItems.map((menu, index) => (
            <Link
              key={`left-header-menu-${index}`}
              href={menu.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full items-center text-sm font-medium text-[var(--navbar-text)] hover:text-[var(--navbar-hover-text)]"
            >
              {menu.label}
            </Link>
          ))}
        </nav>
      )}

      {/* Slot the course-content layout portals its course controls into
          (new chat, autoplay, media dropdown, fullscreen). Empty — and
          therefore zero-width — on every other page. */}
      <div id={NAVBAR_COURSE_CONTROLS_ID} className="mr-3 ml-auto flex shrink-0 items-center" />
    </div>
  );

  // Right-side tenant-configured links — handed to the shell's
  // `modeSwitcher` slot, which positions them right before the invariant
  // cluster. (Studio and Analytics live in the sidebar.)
  // Labelled on both sides so it reads as a two-way switch: whichever flow is
  // on screen, the other one is named right there to go back to.
  //
  // User sits left and Admin right, and the thumb travels left→right as
  // `checked` goes false→true — so `checked` has to mean the ADMIN flow for the
  // thumb to rest on the side naming the flow you are in. The accessible name
  // follows that polarity rather than the `flow=user` param it is derived from.
  const onboardingFlowSwitch = null;
  // const onboardingFlowSwitch =
  //   isUserLoggedIn && isAdmin && isOnboardingPage ? (
  //     <div className="flex items-center gap-2.5" data-testid="onboarding-flow-toggle">
  //       <Label
  //         htmlFor="onboarding-flow-toggle-switch"
  //         className={`cursor-pointer text-sm whitespace-nowrap text-[var(--navbar-text)] ${
  //           previewingUserOnboarding ? 'font-semibold' : 'font-normal opacity-60'
  //         }`}
  //       >
  //         User
  //       </Label>
  //       <Switch
  //         id="onboarding-flow-toggle-switch"
  //         checked={!previewingUserOnboarding}
  //         onCheckedChange={(showAdminFlow) => handleOnboardingFlowChange(!showAdminFlow)}
  //         aria-label="Show admin setup flow"
  //         // The theme's blue when on, like the app's other switches. Read as a
  //         // var rather than `bg-primary`: ThemeInitializer overwrites --primary
  //         // with a hex colour at runtime, which Tailwind's hsl() wrapper cannot
  //         // consume.
  //         className="data-[state=checked]:bg-[var(--primary)]"
  //       />
  //       <Label
  //         htmlFor="onboarding-flow-toggle-switch"
  //         className={`cursor-pointer text-sm whitespace-nowrap text-[var(--navbar-text)] ${
  //           previewingUserOnboarding ? 'font-normal opacity-60' : 'font-semibold'
  //         }`}
  //       >
  //         Admin
  //       </Label>
  //     </div>
  //   ) : null;

  // Mirrors the OS SPA: inline from xl up (the shell hides the slot below
  // that), where the profile dropdown carries the same switch instead.
  const learnerModeSwitch =
    isUserLoggedIn && isPlatformAdmin ? (
      <div className="flex items-center gap-2" data-testid="learner-mode-toggle">
        <span
          className={`text-sm whitespace-nowrap text-[var(--navbar-text)] ${
            isInstructorMode ? 'opacity-60' : 'font-semibold'
          }`}
        >
          User
        </span>
        <LearnerModeSwitch />
        <span
          className={`text-sm whitespace-nowrap text-[var(--navbar-text)] ${
            isInstructorMode ? 'font-semibold' : 'opacity-60'
          }`}
        >
          Admin
        </span>
      </div>
    ) : null;

  const rightLinks =
    additionalRightHeaderMenuItems.length > 0 ? (
      <>
        {additionalRightHeaderMenuItems.map((menu, index) => (
          <Link
            key={`right-header-menu-${index}`}
            href={menu.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center text-sm font-medium whitespace-nowrap text-[var(--navbar-text)] hover:text-[var(--navbar-hover-text)]"
          >
            {menu.label}
          </Link>
        ))}
      </>
    ) : undefined;

  // The shell's `modeSwitcher` slot sits just left of the invariant right
  // cluster (search, bell, profile) — where a page-scoped control belongs.
  const modeSwitcher =
    onboardingFlowSwitch || rightLinks || learnerModeSwitch ? (
      <>
        {onboardingFlowSwitch}
        {rightLinks}
        {learnerModeSwitch}
      </>
    ) : undefined;

  return (
    // Keep the banner landmark the app (and e2e) relies on; the SDK shell
    // renders the inner <nav>.
    <header className="flex-shrink-0">
      <PlatformNavbar
        left={leftCluster}
        modeSwitcher={modeSwitcher}
        search={discoverEnabled ? { onSubmit: handleSearchSubmit } : null}
        creditBalance={
          isUserLoggedIn
            ? {
                tenantKey: tenant,
                currentTenant: currentTenant
                  ? { key: currentTenant.key, show_paywall: currentTenant.show_paywall }
                  : null,
                stripeEnabled: config.settings.stripeEnabled(),
                isLiveAdmin: isPlatformAdmin && isInstructorMode,
                userOnFreeTrial,
                mainPlatformKey: config.settings.mainPlatformKey(),
                currentUserEmail: getUserEmail() ?? '',
                username: getUserName() ?? '',
              }
            : null
        }
        notifications={
          isUserLoggedIn
            ? {
                org: tenant,
                userId: getUserName() ?? '',
                isAdmin: isPlatformAdmin && isInstructorMode,
                onViewNotifications: handleViewNotifications,
              }
            : null
        }
        profile={
          isUserLoggedIn ? (
            <div className="relative" data-tour={TOUR_TARGET.profile}>
              <UserProfileButton />
            </div>
          ) : undefined
        }
        visibleToLoggedInUsersOnly={isUserLoggedIn}
        onLoginClick={() => redirectToAuthSpaJoinTenant(tenant, undefined, true)}
        className="mb-0 h-16 border-[var(--border)] bg-[var(--navbar-bg)] md:h-20"
      />
    </header>
  );
}

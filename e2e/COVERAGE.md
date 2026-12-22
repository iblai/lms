# SkillsAI E2E Coverage — User Journey Checklist

> Last updated: 2026-12-18 | 331 checkpoints | 43 journeys | 100% covered

## How This Works

Each **checkpoint** maps to a concrete user action or verification within a spec file.
Coverage = `covered_checkpoints / total_checkpoints * 100`.

When adding a new page or modifying an existing user flow:

1. Add checkpoints to the relevant journey below (or create a new journey)
2. Write Playwright tests for each checkpoint
3. Mark the checkpoint `[x]` once the test is in the suite and passing
4. The pre-push hook and CI workflow will block pushes with uncovered routes

---

## Journey 1: Authentication (5 checkpoints) — `journeys/01-authentication.spec.ts`

**Source files:** `app/sso-login/page.tsx`, `app/sso-login-complete/page.tsx`, `components/tenant-redirect.tsx`

- [x] Unauthenticated user is redirected to SSO login page when accessing a protected route
- [x] User can authenticate via SSO and is redirected to /sso-login-complete
- [x] After SSO completion, user is redirected to /home or /start based on account state
- [x] Unauthenticated user accessing /home directly is redirected to /sso-login
- [x] A user sent to sign in from a page (a link without the tenant prefix, on a device that knows no tenant) returns to that page, query kept, under the signed-in tenant

---

## Journey 2: Onboarding — First-Time User (5 checkpoints) — `journeys/02-onboarding-first-time-user.spec.ts`

**Source files:** `app/start/page.tsx`, `app/home/page.tsx`, `app/platform/[tenant]/start/page.tsx`, `app/platform/[tenant]/home/page.tsx`

- [x] First-time user is directed to the /start onboarding page after authentication
- [x] Onboarding page displays welcome content and interest selection UI
- [x] User can complete onboarding steps and proceed to the home dashboard
- [x] Returning user bypasses onboarding and lands directly on /home
- [x] Onboarding page has proper heading and navigation elements

---

## Journey 3: Home Dashboard (9 checkpoints) — `journeys/03-home-dashboard.spec.ts`

**Source files:** `app/home/page.tsx`, `components/home/home-hero.tsx`, `components/home/home-activity-overview.tsx`, `components/home/home-discover-rail.tsx`

- [x] Home page loads with the hero greeting band and primary CTAs (Explore Catalog / My Courses)
- [x] Courses rail displays cards for the tenant's `lms_dashboard_courses_display` mode (catalog / enrolled / recommended); an empty catalog shows the no-courses box (create-course CTA for admins, contact-support otherwise)
- [x] My Courses CTA opens the enrolled catalog view
- [x] Clicking an enrolled catalog card navigates to the course about page
- [x] Clicking a courses rail card navigates to the content page
- [x] Activity Overview band is absent from the home page (stats live on profile Activity)
- [x] "View All" or "See more" links in course sections navigate to appropriate pages
- [x] Home page loads without console errors
- [x] Courses rail heading matches the tenant's `lms_dashboard_courses_display` setting and its "See More" opens Discover on the same filter (`enrolled=true` / `recommended=true` / unfiltered catalog)

---

## Journey 4: Course About (7 checkpoints) — `journeys/04-course-about-and-configuration.spec.ts`

**Source files:** `app/courses/[course_id]/page.tsx`, `app/platform/[tenant]/courses/[course_id]/page.tsx`, `app/platform/[tenant]/courses/[course_id]/_components/about-tab.tsx`, `components/content-hero.tsx`, `components/course-access-guard.tsx`

> The admin Configuration/Learning Info/Instructors tabs and the Authoring link were moved off the about page into the course-content view; their coverage now lives in Journey 5 (`tabs-24`..`tabs-32`).

- [x] Course about page loads with course title heading (h1) visible
- [x] Course description, instructor info, and enrollment details are displayed
- [x] "Access Course" button is visible for enrolled users and navigates to course content
- [x] Enrollment button is shown for non-enrolled users
- [x] About page exposes only About and Syllabus tabs; Configuration/Learning Info/Instructors tabs and the Authoring link are absent, and Syllabus still switches within the page
- [x] Mobile viewport (375px): the hero (course image, CTA and facts strip) comes before the About description, visually and in the DOM
- [x] The hero (over the course banner when set) repeats the navbar title (the only h1) as its headline beside the CTA, with a facts strip of labelled values; the About tab follows with the Course Description

---

## Journey 5: Course Content — Tab Navigation & Iframes (41 checkpoints) — `journeys/05-course-content-tabs.spec.ts`

**Source files:** `app/course-content/[course_id]/course/page.tsx`, `app/course-content/[course_id]/agent/page.tsx`, `app/course-content/[course_id]/progress/page.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/page.tsx`, `app/course-content/[course_id]/dates/page.tsx`, `app/course-content/[course_id]/discussion/page.tsx`, `app/course-content/[course_id]/instructor/page.tsx`, `app/course-content/[course_id]/bookmarks/page.tsx`, `app/course-content/[course_id]/configuration/page.tsx`, `app/course-content/[course_id]/learning-info/page.tsx`, `app/course-content/[course_id]/instructors/page.tsx`, `app/course-content/[course_id]/analytics/page.tsx`, `app/platform/[tenant]/course-content/[course_id]/monetization/page.tsx`, `app/course-content/[course_id]/layout.tsx`, `components/course-content-tabs.tsx`, `components/course-content-header.tsx`, `components/course-admin-shell.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/course-gradebook.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/all-grades.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/assessment-grades.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/user-assessment-panel.tsx`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/use-assessment-units.ts`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/use-course-grade.ts`, `app/platform/[tenant]/course-content/[course_id]/gradebook/_components/grade-override-dialog.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/instructor-dashboard.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/overview-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/membership-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/cohorts-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/extensions-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/attempts-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/reports-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/certificates-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/instructor-ui.tsx`, `services/instructor.ts`, `app/platform/[tenant]/course-content/[course_id]/progress/_components/course-progress.tsx`, `app/platform/[tenant]/course-content/[course_id]/progress/_components/progress-grades.tsx`, `app/platform/[tenant]/course-content/[course_id]/progress/_components/progress-utils.ts`, `app/platform/[tenant]/course-content/[course_id]/dates/_components/course-dates.tsx`, `app/platform/[tenant]/course-content/[course_id]/dates/_components/dates-utils.ts`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/course-discussions.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/posts-list.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/thread-view.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/comment-item.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/post-form.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/topics-view.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/learners-view.tsx`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/discussion-utils.ts`, `app/platform/[tenant]/course-content/[course_id]/discussion/_components/discussion-html.tsx`, `services/course-home.ts`, `services/discussions.ts`, `utils/course-outline-links.ts`, `components/course-lesson-navigator.tsx`, `components/course-agent-chat.tsx`, `components/assessment-mentor-chat.tsx`, `utils/assessment-mentor.ts`, `hooks/courses/use-course-agent-bridge.ts`, `components/course-access-guard.tsx`, `components/edx-iframe/edx-iframe.tsx`, `hooks/courses/edx-iframe-context.ts`, `hooks/courses/use-edx-iframe-loaded.ts`, `hooks/courses/use-edx-iframe.ts`, `components/course-media-dropdown.tsx`, `services/course-metadata.ts`, `hooks/courses/use-course-user-roles.ts`

- [x] Course content page loads with Progress and Dates tab links (Discussions too when the course has them), plus the Course and/or Agent tab (the Course tab is hidden when the course turns off `course_content_mode` for the viewer)
- [x] Course tab displays an iframe with edX course content loaded _(skips when the course hides the Course tab)_
- [x] Progress tab renders natively off the course-home progress API: "Your progress", the course-completion ring, the current/passing grade bar, the grade summary (or the no-grading-policy note), detailed grades and related links
- [x] Dates tab renders natively off the course-home dates API: "Important dates" and a timeline grouped by day with the Today marker (or the empty state)
- [x] Discussions tab (first enrolled course that has discussions) renders natively with All posts / My posts / Topics / Learners views; Topics lists the course topics and Learners the activity table
- [x] Discussions tab shows the thread list or the "Nothing here yet" empty state, and opening a post puts `?thread=` in the URL and renders it beside the list
- [x] "Add a post" button opens the native post form (Discussion/Question type, topic area, title, content) with Submit disabled until it is filled
- [x] A new discussion post can be created, opens straight away, takes a response, and is deleted again
- [x] Administration area (staff) renders natively behind one "Administration" tab — a grouped section nav (Overview · Grades · Membership · Cohorts · Extensions · Attempts · Certificates · Reports · Analytics · Settings · Authoring), overview stat cards, and `?section=` deep links _(skips gracefully if absent)_
- [x] Bookmarks tab is accessible from the course content navigation _(if available)_
- [x] URL updates correctly when switching between tabs
- [x] No error messages (Bad request, 500, Server error, or the native pages' "Couldn't load" banner) appear on any course tab the course shows
- [x] Agent tab is visible when `course.agent_content_mode === true` and its link points at `/course-content/<id>/agent`
- [x] `/agent` route mounts the `<agent-ai>` chat full-width and keeps the edX iframe attached but hidden via Tailwind's `hidden` class
- [x] The `/agent` tab shows a course-loading spinner and only mounts `<agent-ai>` once the hidden edX iframe has loaded
- [x] `CourseAccessGuard` redirects to `/error/403` when visiting `/agent` on a course where `agent_content_mode !== true`
- [x] Previous / Keep Learning buttons in the tabs row switch units and flip the URL's `unit_id`
- [x] Switching units on the `/agent` tab fires the `Switched to "<unit>"` confirmation toast
- [x] Switching units on the `/agent` tab posts a `MENTOR:CHAT_ACTION_ADD_MESSAGE` into the `<agent-ai>` shadow-root iframe and the agent renders an AI response
- [x] New-chat button (in the navbar course controls) on the `/agent` tab renders once the mentor spinner is hidden, posts `MENTOR:NEW_CHAT`, and surfaces the iframe's `.chat-welcome-button`
- [x] The `/agent` tab offers no Learn/Assess switch (nor its hint popover)
- [x] An assessment unit whose outline entry lists an `ibl_mentor_xblock` child opens on `/agent` with a "Switched to assessment mode" toast and embeds that mentor straight into the page (`<agent-ai>` carrying the xblock's `mentor` and `edxusageid`, grading on), with no edX iframe and no course-loading spinner _(skips gracefully when the outline lists no such unit)_
- [x] On mobile viewports the vertical 3-dot course-controls popover lists the controls (e.g. Fullscreen) with no Learn/Assess switch
- [x] Authoring tab links to `<studio-url>/course/<course-id>` and opens in a new tab _(admin only)_
- [x] Settings tab (platform admin) navigates to `/course-content/<id>/configuration` and renders the `configuration-tab` _(admin only)_
- [x] Configuration route displays the Credentials section (heading, "Add Credential" button, list toggle) _(admin only)_
- [x] Credential creation modal opens with form fields and closes on cancel _(admin only)_
- [x] Advanced Settings expands and collapses on the configuration route _(admin only)_
- [x] Advanced Settings search filters settings and restores on clear _(admin only)_
- [x] Save Changes button appears after modifying an advanced setting _(admin only)_
- [x] Learning Info tab (when `course.learning_info` is non-empty) navigates to `/learning-info` and renders the "What You'll Learn" section _(skips gracefully if tab absent)_
- [x] Instructors tab (when `course.instructor_info.instructors` is non-empty) navigates to `/instructors` and renders the instructors list _(skips gracefully if tab absent)_
- [x] Analytics tab (gated on the `can_view_analytics` RBAC permission) navigates to `/analytics` and renders `AnalyticsCourseDetail` (enrollment stat cards + Enrolled Users table) _(permission-gated; skips gracefully if absent)_
- [x] Agent tab fullscreen toggle expands the chat into a fixed inset-0 overlay and the floating exit bubble restores the normal layout
- [x] Unit media dropdown (beside the fullscreen control) lists the current unit’s pdf / video / ibl-media-catalog blocks with name and type; selecting one previews `student_view_url` in an overlay on the Agent tab and posts a `SCROLL_TO` message to the edX iframe on the Course tab _(skips gracefully when the unit has no media blocks)_
- [x] Course content layout requests the signed-in user's role listing (`GET /api/enrollment/v1/roles/` through DM's proxy, scoped to the caller with no `username` / `email` / `user_id` parameter) so course-scoped roles can gate the staff tabs
- [x] Staff pages share one "Administration" tab (after the divider in the tab row) whose nav follows the course-role gates: `course-staff` / `course-instructor` (and platform admins) see every section including Authoring, `course-limited-staff` sees the instructor sections / Settings / Analytics but never Authoring, and a viewer with no staff role sees neither the tab nor the area
- [x] Grades (staff only, same gate as the admin Overview) navigates to `/gradebook`; a course with agent-graded units opens on Assessments (users who have taken one, latest grade per unit, a panel with feedback and rubric) with a switch to All Grades, any other course opens on All Grades directly; All Grades renders the native grade table off the grades API (learner count, search, per-subsection columns, Percent/Absolute score view, a Filters popover with the edX gradebook's filters — assignment type / assignment / assignment grade range, overall grade range, track, cohort, include course team — and removable filter chips; learners are shown by profile name or email, never username) _(skips gracefully for non-staff viewers)_
- [x] Discussions tab is left out of the tab row when the course's threads list (`GET /api/discussion/v1/threads/`) answers 404 (edX's HTML error page, not JSON), and a direct visit to `/discussion` shows a "Discussions aren't available" notice instead of the forum
- [x] An assessment unit whose outline entry lacks the `ibl_mentor_xblock` child (a course not republished since the outline gained it) but whose `getCourseBlockDetails` still carries one falls back to assessment mode on the edX iframe (iframe shown, no page-embedded mentor) with the "Switched to assessment mode" toast _(skips gracefully when the outline lists no such unit)_
- [x] Monetization (platform admin or course staff, on a tenant with monetization on and `#can_sell_items`) navigates to `/monetization` and renders the SDK's ItemMonetization for the course: the paywall wizard, or while Stripe is not ready the Stripe setup for the organization owner (a notice for other sellers) _(skips gracefully when the tab is not offered)_

---

## Journey 6: Public Profile (6 checkpoints) — `journeys/06-profile-activity.spec.ts`

**Source files:** `app/profile/public/page.tsx`, `app/profile/layout.tsx`, `components/profile-tabs.tsx`

- [x] Public Profile tab is active on /profile/public
- [x] About section displayed by default
- [x] User name heading is displayed
- [x] Profile navigation tabs (Activity, Skills, Credentials, Pathways, Programs, Courses) are visible
- [x] Tab navigation works between profile sub-routes
- [x] Public profile has content tabs (About, Education, Experience)

---

## Journey 7: Profile — Skills (5 checkpoints) — `journeys/07-profile-skills.spec.ts`

**Source files:** `app/profile/skills/page.tsx`, `components/skill-box.tsx`, `components/default-empty-box.tsx`

- [x] Skills page loads with Earned, Self-Reported, and Desired sections
- [x] Skill cards show name or empty state message
- [x] Clicking self-reported skill opens detail modal
- [x] Skill detail modal can be closed
- [x] Add Skill button opens dialog

---

## Journey 8: Profile — Credentials (5 checkpoints) — `journeys/08-profile-credentials.spec.ts`

**Source files:** `app/profile/credentials/page.tsx`, `components/credential-box.tsx`

- [x] Credentials page (/profile/credentials) loads and displays credentials or empty state
- [x] Credential cards display credential name, issuer, and badge/certificate image
- [x] Clicking a credential card opens a detail modal with full credential information
- [x] Credential detail modal can be closed
- [x] Download or share button is available for issued credentials _(if applicable)_

---

## Journey 9: Profile — Pathways (5 checkpoints) — `journeys/09-profile-pathways.spec.ts`

**Source files:** `app/profile/pathways/page.tsx`, `app/platform/[tenant]/pathways/[pathway_id]/page.tsx`

- [x] Pathways page (/profile/pathways) loads and displays learning pathways or empty state
- [x] Pathway cards display pathway name, description, and progress indicator
- [x] Clicking a pathway card navigates to the pathway detail page
- [x] Pathway detail page shows content cards and the sidebar (banner, CTA, progress)
- [x] "Create Pathway" button is visible for users with appropriate permissions _(admin only)_

---

## Journey 10: Profile — Programs (10 checkpoints) — `journeys/10-profile-programs.spec.ts`

**Source files:** `app/profile/programs/page.tsx`, `app/programs/[program_id]/page.tsx`

- [x] Programs page (/profile/programs) loads with "My programs" tab visible
- [x] Program cards display or "No programs found." empty state is shown
- [x] Clicking a program card navigates to the program detail page at `/programs/[program_id]`
- [x] Program detail page displays the program name heading and card image
- [x] Browser back from the detail page returns to /profile/programs
- [x] About and Courses tabs sit in an underlined tab bar like the course about page (About selected by default); admins also get a Settings tab
- [x] Settings tab displays form sections: Basic Information, Pricing & Dates, Visibility & Access, Images, Social & Promotion _(admin only)_
- [x] Switching between About → Courses → Settings tabs updates content correctly _(admin only)_
- [x] Clicking a course card on the program detail page navigates to the course page
- [x] "My programs" and "Assigned programs" tabs can be toggled _(if both available)_

---

## Journey 11: Profile — Courses (4 checkpoints) — `journeys/11-profile-courses.spec.ts`

**Source files:** `app/profile/courses/page.tsx`

- [x] Courses page (/profile/courses) loads and displays the user's enrolled courses or empty state
- [x] Course cards show course name, progress, and organization info
- [x] Clicking a course card navigates to the course about page
- [x] Pagination or "Load more" works when the user has many courses

---

## Journey 12: Profile — Public (3 checkpoints) — `journeys/12-profile-public.spec.ts`

**Source files:** `app/profile/public/page.tsx`

- [x] Public profile page (/profile/public) loads and displays the user's public-facing information
- [x] Public profile shows user name, bio/about, and visible skills or credentials
- [x] Public profile page has appropriate heading and does not expose private information

---

## Journey 13: Recommended Courses (5 checkpoints) — `journeys/13-recommended-courses.spec.ts`

**Source files:** `app/recommended/page.tsx`

- [x] Recommended page (/recommended) loads and displays recommended course cards or empty state
- [x] Recommended course cards show course title, description, and thumbnail
- [x] Clicking a recommended course card navigates to the course about page
- [x] Recommendations are personalized (different from generic catalog results)
- [x] Page has proper heading and section labels

---

## Journey 14: Course Discovery — Centralized Catalog (9 checkpoints) — `journeys/14-course-discovery.spec.ts`

**Source files:** `app/discover/page.tsx`, `components/discover-content-card.tsx`, `hooks/discover/use-discover.ts`, `hooks/discover/use-user-enrollments.ts`

- [x] Discover page (/discover) loads with course catalog cards and search input
- [x] Search input filters the course catalog by title/keyword
- [x] Faceted filters (subject, level, availability) are visible and functional
- [x] Applying a filter narrows the displayed course results
- [x] Clearing filters restores the full catalog
- [x] Clicking a course card navigates to the course about page
- [x] Filter drawer opens and closes on mobile viewport _(if applicable)_
- [x] Pagination or infinite scroll loads additional courses
- [x] Enrolled catalog view (`?content=<type>&enrolled=true`, deep-linked by the sidebar Courses/Programs/Pathways items) lists the user's enrollments with "Enrolled" pills; removing the Enrollment filter returns to the full catalog

---

## Journey 15: Notifications (7 checkpoints) — `journeys/15-notifications.spec.ts`

**Source files:** `app/notifications/page.tsx`, `app/notifications/[notificationId]/page.tsx`

- [x] Notification bell icon is visible in the NavBar
- [x] Clicking the notification bell opens the notifications dropdown with recent notifications
- [x] Clicking "View All" or navigating to /notifications shows the full notification list
- [x] Notification list displays notification titles, timestamps, and read/unread indicators
- [x] Clicking a notification navigates to the notification detail page
- [x] Notification detail page displays the full notification content
- [x] "Mark all as read" button is visible and functional

---

## Journey 16: Analytics Overview (6 checkpoints) — `journeys/16-analytics-overview.spec.ts`

**Source files:** `app/analytics/page.tsx`, `app/analytics/layout.tsx`, `app/loading.tsx`, `components/analytics-sidebar.tsx`, `components/spinner.tsx`

- [x] Analytics page (/analytics) loads with an Overview tab and summary dashboard _(admin only)_
- [x] Overview displays key metrics cards (users, courses, engagement stats)
- [x] Analytics sidebar tabs (Overview, Users, Courses, Programs, Topics, Transcripts, Financial, Data Reports) are visible
- [x] Time filter controls are functional and update dashboard data
- [x] Groups filter dropdown is visible and can filter analytics by user groups
- [x] Global suspense loader (`app/loading.tsx` + `components/spinner.tsx`) hides before analytics content renders

---

## Journey 17: Analytics Users (5 checkpoints) — `journeys/17-analytics-users.spec.ts`

**Source files:** `app/analytics/users/page.tsx`, `app/analytics/users/registered/page.tsx`, `app/analytics/users/active/page.tsx`, `app/analytics/users/at-risk/page.tsx`

- [x] Users analytics page (/analytics/users) loads with user metric cards and charts _(admin only)_
- [x] Registered users sub-page is accessible and shows registration data
- [x] Active users sub-page shows activity metrics
- [x] At-risk users sub-page shows at-risk indicators
- [x] Time filter controls update the user analytics data

---

## Journey 18: Analytics Content — Courses & Programs (8 checkpoints) — `journeys/18-analytics-content.spec.ts`

**Source files:** `app/analytics/courses/page.tsx`, `app/analytics/courses/[courseId]/page.tsx`, `app/analytics/programs/page.tsx`, `app/analytics/programs/[programId]/page.tsx`

- [x] Courses analytics page (/analytics/courses) loads with course metrics and list _(admin only)_
- [x] Course metrics display enrollment counts, completion rates, and engagement data
- [x] Clicking a course navigates to the course detail analytics page
- [x] Course detail page shows granular analytics for the selected course
- [x] Programs analytics page (/analytics/programs) loads with program metrics and list
- [x] Clicking a program navigates to the program detail analytics page
- [x] Program detail page shows program-level analytics and course breakdowns
- [x] Time filter controls update data on both courses and programs analytics pages

---

## Journey 19: Analytics Topics, Transcripts & Financial (6 checkpoints) — `journeys/19-analytics-topics-transcripts-financial.spec.ts`

**Source files:** `app/analytics/topics/page.tsx`, `app/analytics/transcripts/page.tsx`, `app/analytics/financial/page.tsx`

- [x] Topics analytics page (/analytics/topics) loads with topic cards and charts _(admin only)_
- [x] Topics page displays skill/topic distribution and engagement data
- [x] Transcripts analytics page (/analytics/transcripts) loads with transcript metrics
- [x] Transcripts page shows average message length, AI costs, and rating data
- [x] Financial analytics page (/analytics/financial) loads with cost cards and provider charts
- [x] Financial page displays cost breakdowns per day, by provider, and per user

---

## Journey 20: Analytics Reports (15 checkpoints) — `journeys/20-analytics-reports.spec.ts`

**Source files:** `app/analytics/reports/page.tsx`, `app/reports/[tenantKey]/[reportName]/page.tsx`

- [x] Navigate to Data Reports tab from the Analytics page _(admin only)_
- [x] All report cards (User Report, User Metadata, Chat History) display with download buttons
- [x] CSV editor dialog opens when clicking download on the User Report
- [x] CSV data is displayed in an editable table format with headers and rows
- [x] Cell values can be edited in the CSV editor
- [x] New row can be added via the Add Row button
- [x] Edited CSV saves successfully and triggers a file download
- [x] CSV editor closes without saving when Cancel is clicked
- [x] CSV editor closes when clicking Close button
- [x] CSV editor has proper ARIA labels and roles (dialog, table, buttons)
- [x] CSV editor opens for User Metadata Report with company column
- [x] Chat History report downloads directly without opening the CSV editor
- [x] Combined recommendation report cards have proper data-testids _(feature-gated)_
- [x] Combining reports dialog appears and can be cancelled _(feature-gated)_
- [x] Report download page shows preparing → complete phases and Back Home button

---

## Journey 21: Search (5 checkpoints) — `journeys/21-search.spec.ts`

**Source files:** `app/discover/page.tsx`, `components/nav-bar.tsx`

- [x] Global search input is accessible from the NavBar
- [x] Typing a query in global search displays results or navigates to the discover page
- [x] Search results show course cards matching the query
- [x] Clearing the search input resets results
- [x] Search works from the discover page's dedicated search input

---

## Journey 22: Navigation — NavBar & Sidebar (15 checkpoints) — `journeys/22-navigation-navbar.spec.ts`

**Source files:** `components/nav-bar.tsx`, `components/app-sidebar/index.tsx`, `components/header/profile/user-profile-button.tsx`, `components/header/learner-mode-switch.tsx`, `hooks/use-learner-mode.ts`, `lib/config.ts`

- [x] NavBar (PlatformNavbar shell) renders with Search, Notifications, and User Profile elements
- [x] Sidebar "Home" item navigates to /home
- [x] Profile is reachable from the user profile dropdown
- [x] Recommended catalog view (`?recommended=true`) lists recommendations with "Recommended" pills
- [x] Sidebar "Discover" item navigates to /discover
- [x] Sidebar "Analytics" menu navigates to /analytics _(admin only — skips for non-admin)_
- [x] User profile dropdown opens with Profile link, tenant selector, and logout option
- [x] Sidebar logo navigates to the home page
- [x] Navbar shows the current course title on a course page (no enrolled-courses dropdown)
- [x] Admin switches the navbar User/Admin toggle; User mode hides staff sidebar entries, Admin mode restores them _(admin only — skips for non-admin)_
- [x] Below xl the User/Admin toggle moves from the navbar into the profile dropdown _(admin only — skips for non-admin)_
- [x] Profile dropdown Help link opens the help center in exactly one new tab _(skips when the tenant sets `show_help: false`)_
- [x] A live admin of a paywall tenant sees the SDK credit balance just left of the notification bell, with the credits actions in its dropdown; others do not see it
- [x] A free-trial user sees the admin cluster in the sidebar and each entry opens the SDK plan picker instead of the action _(skips for other accounts)_
- [x] On a 320px viewport a truncated navbar course title shows an ⓘ button whose popover reveals the full title inside the viewport and closes on Escape; a title that fits gets no ⓘ

---

## Journey 23: Edit Profile Dialog (8 checkpoints) — `journeys/23-edit-profile-dialog.spec.ts`

**Source files:** `components/edit-profile-dialog.tsx`

- [x] Edit Profile dialog opens from the profile dropdown or profile page
- [x] Basic tab displays editable fields: Full Name, Email (read-only), Title, About
- [x] Social tab shows social media URL fields
- [x] Education tab has "Add Education" button that opens a sub-dialog with required fields
- [x] "I currently study here" toggle disables the end date field
- [x] Experience tab has "Add Experience" button that opens a sub-dialog
- [x] "I currently work here" toggle disables the end date field
- [x] Changes can be saved via "Save Changes" button; dialog can be closed via Cancel/Close

---

## Journey 24: Mobile View (7 checkpoints) — `journeys/24-mobile-view.spec.ts`

**Source files:** `components/app-sidebar/index.tsx`, `components/nav-bar.tsx`, `app/home/page.tsx`

- [x] Sidebar mobile sheet opens via the navbar hamburger and displays menu items on mobile viewport (375×812)
- [x] Course nav tabs never overflow their container; tabs that don't fit collapse into the "More" overflow menu and stay reachable
- [x] EdX iframe container has course-edx-iframe-container class and correct active-tab class per tab
- [x] Mobile viewport: non-course tabs (Progress, Dates, Discussion) have no padding on iframe container
- [x] Mobile viewport: Course tab retains padding on iframe container
- [x] Desktop viewport: all tab containers retain padding
- [x] Key pages (Home, Discover, Profile) render correctly on mobile without overflow

---

## Journey 25: Chat Embed — Mentor Widget (6 checkpoints) — `journeys/25-chat-embed.spec.ts`

**Source files:** `components/chat-button.tsx`, `components/chat/index.tsx`

- [x] "Open chat assistant" button is visible on pages that support the embed mentor widget
- [x] Clicking the chat button opens the embedded chat panel
- [x] User can type a message in the chat input and send it
- [x] Chat receives an AI response from the embedded mentor
- [x] Chat panel can be closed
- [x] Display Mentor AI checkbox in profile controls the visibility of the chat button

---

## Journey 26: Error Pages (4 checkpoints) — `journeys/26-error-pages.spec.ts`

**Source files:** `app/error/[code]/page.tsx`, `app/not-found.tsx`, `components/error-page-content.tsx`

- [x] Navigating to /error/404 displays a "Page Not Found" error page
- [x] Navigating to /error/403 displays a "Forbidden" error page
- [x] Navigating to a non-existent route renders the 404 page in place (URL unchanged, 404 status)
- [x] Error pages include a link or button to navigate back to Home

---

## Journey 27: UI Render Console Errors (3 checkpoints) — `journeys/27-ui-render-console-errors.spec.ts`

**Source files:** `app/home/page.tsx`, `app/discover/page.tsx`, `app/profile/page.tsx`

- [x] Authenticated user navigates to /home and sees no render failures or unignored console errors
- [x] Authenticated user navigates to /discover and sees no render failures or unignored console errors
- [x] Authenticated user navigates to /profile and sees no render failures or unignored console errors

---

## Journey 28: Tenant Management & Invitations (8 checkpoints) — `journeys/28-tenant-management-invitations.spec.ts`

**Source files:** `components/account-dialog.tsx`, `components/account-button.tsx`

- [x] Admin can open the tenant/account dialog from the profile dropdown _(admin only)_
- [x] Management tab displays "Invite" button for admin users
- [x] Admin can open the Invite Users modal and send an invite via email
- [x] Invite modal Courses tab has searchable user and course selection fields
- [x] Invite modal Programs tab has a searchable program selection
- [x] Provider Configuration card is visible in Advanced Settings with expand/collapse and table display _(admin only)_
- [x] External Credential Mapping card is visible with expand/collapse and add dialog _(admin only)_
- [x] Provider Configuration add dialog has required fields and Cancel closes it _(admin only)_

---

## Journey 29: Accessibility — WCAG 2.1 AA (10 checkpoints) — `journeys/29-accessibility-wcag.spec.ts`

**Source files:** `app/home/page.tsx`, `app/discover/page.tsx`, `app/profile/page.tsx`, `app/analytics/page.tsx`, `components/program-detail-modal.tsx`

- [x] Home page has no critical accessibility violations (axe-core scan)
- [x] Discover page has no critical accessibility violations
- [x] Profile page has no critical accessibility violations
- [x] Course about page has no critical accessibility violations
- [x] Analytics overview page has no critical accessibility violations _(admin only)_
- [x] Edit Profile dialog has proper ARIA attributes (tablist, tabpanel, aria-selected, aria-controls)
- [x] Program detail modal has proper dialog role and keyboard navigation
- [x] Notification dropdown has proper ARIA attributes
- [x] All major interactive elements have accessible names
- [x] No images without alt text on key pages

---

## Journey 30: Course Access Guard — Cross-Tenant Redirect (5 checkpoints) — `journeys/30-course-access-guard-tenant-redirect.spec.ts`

**Source files:** `components/course-access-guard.tsx`, `utils/helpers.ts`, `app/platform/[tenant]/course-content/[course_id]/layout.tsx`

- [x] Renders course about page when `course.platform_key` matches the current tenant
- [x] Renders course about page when `course.platform_key === 'main'`
- [x] Empty metadata response surfaces `/error/404`
- [x] Renders course about page for a foreign `platform_key` (cross-tenant gating removed)
- [x] Unenrolled learner opening course content is redirected to the course about page

---

## Journey 32: Program Detail Page (13 checkpoints) — `journeys/32-program-detail-page.spec.ts`

**Source files:** `app/programs/[program_id]/page.tsx`, `app/profile/programs/page.tsx`, `components/discover-content-card.tsx`, `app/platform/[tenant]/programs/[program_id]/page.tsx`, `app/platform/[tenant]/programs/[program_id]/_components/program-about.tsx`, `app/platform/[tenant]/programs/[program_id]/_components/program-courses-editor.tsx`, `app/platform/[tenant]/programs/[program_id]/_components/program-hero.tsx`

- [x] Clicking a profile > programs card navigates to `/programs/[program_id]` and renders the page
- [x] Clicking a discover program card navigates to `/programs/[program_id]`, renders the page and names the program in the navbar (not its URL id)
- [x] Program name (navbar and page hero, over the banner when set), card image and facts strip are visible on the detail page
- [x] About and Courses tabs sit in an underlined tab bar like the course about page (About selected by default); admins also get a Settings tab
- [x] Tab switching About → Courses → Settings updates `aria-selected` and tab content _(admin only)_
- [x] Settings tab renders Basic Information, Pricing & Dates, Visibility & Access, Images, Social & Promotion sections plus Save button _(admin only)_
- [x] Every viewer gets the About and Courses tabs; the Courses tab lists the program courses (or the empty state), as catalog cards — editable for admins; non-admins get no Settings tab
- [x] Clicking a course card on the program page (learner list or admin editor) navigates to `/courses/[course_id]`
- [x] CTA button shows "Enroll Now" or "Purchase Now" for non-enrolled or paywalled users _(state-dependent)_
- [x] Direct navigation to `/programs/[program_id]` renders the page
- [x] The About tab (description, skills/tag chips and a numbered course overview whose View all courses opens the Courses tab) is shown to every viewer
- [x] Admins add courses to the program from the Courses tab like Studio's program page: Add Course picks from the tenant's courses (or a pasted course ID), the list shows Save/Discard, and discarding restores it _(admin only)_
- [x] Sellers (admins who may sell, on the program's own tenant) get a Monetization tab after Settings that sells the program: the paywall wizard, the Stripe setup for the organization owner, or a notice for other sellers while Stripe is not ready _(skips gracefully when the tab is not offered)_

---

## Journey 33: Analytics Audit (3 checkpoints) — `journeys/33-analytics-audit.spec.ts`

**Source files:** `app/analytics/audit/page.tsx`, `app/platform/[tenant]/analytics/audit/page.tsx`

- [x] Audit tab routes to /analytics/audit and the audit log view renders _(admin only)_
- [x] Audit log filters (user search, action filter) are visible
- [x] Audit log table (USER/ACTION/TIME) or empty state is visible

---

## Journey 34: Admin Onboarding Wizard (6 checkpoints) — `journeys/34-admin-onboarding-wizard.spec.ts`

**Source files:** `app/platform/[tenant]/onboarding/page.tsx`

- [x] Onboarding route renders the SDK wizard's organization step
- [x] Continue is disabled until an organization is named
- [x] Naming the organization advances to the sector step
- [x] Selecting a sector advances to the invite step
- [x] Wizard progress is exposed to assistive tech (progressbar `aria-valuenow`)
- [x] Final step wraps up the setup with a Complete button that finalizes onboarding

---

## Journey 35: User Onboarding (5 checkpoints) — `journeys/35-user-onboarding.spec.ts`

**Source files:** `app/platform/[tenant]/onboarding/page.tsx`, `app/platform/[tenant]/onboarding/onboarding-flow-page.tsx`, `components/nav-bar.tsx`

- [x] Onboarding route serves the member flow to members, and to admins the member flow when configured else the setup flow
- [x] The `?flow=` param picks the onboarding flow for an admin and is ignored for a member; the navbar ships no flow switch
- [x] The member flow's step heading (icon, title, subtitle) is rendered in the navbar rather than above the step
- [x] The member flow never shows the admin setup steps (organization, sector, invite)
- [x] The member flow holds the onboarding route — a tenant with no form configured shows the notice instead of redirecting away

---

## Journey 36: User Onboarding — Per-Agent Links (5 checkpoints) — `journeys/36-user-onboarding-agent-link.spec.ts`

**Source files:** `app/platform/[tenant]/onboarding/[agentId]/page.tsx`, `app/platform/[tenant]/onboarding/onboarding-flow-page.tsx`

- [x] The agent-scoped onboarding route serves the member flow and holds the route, never an error page
- [x] An agent id naming no configured agent shows the "nothing set up" notice rather than substituting another agent
- [x] The tenant's default onboarding agent is reachable by its own per-agent link
- [x] The agent-scoped route never shows the admin setup steps, even for an admin
- [x] An admin can still switch to the setup flow from an agent link; a member cannot

---

## Journey 37: Mentor Embed Loads (5 checkpoints) — `journeys/37-mentor-embed-loads.spec.ts`

**Source files:** `components/course-agent-chat.tsx`, `components/chat-button.tsx`, `app/platform/[tenant]/onboarding/onboarding-flow-page.tsx`, `components/credit-exhaustion-handler.tsx`, `components/app-sidebar/index.tsx`

The mentor is embedded through the `agent-ai` web component, which puts the mentor app in an
iframe inside its own shadow root. The host owns the auth and answers the embed over
`postMessage`; none of that handshake is visible from outside, so when it breaks the embed does
not error — it spins. These checkpoints assert what an outside observer can distinguish.

- [x] The host renders the `agent-ai` component pointed at this tenant's mentor
- [x] The embed reaches the mentor app inside the iframe rather than a spinner or an error
- [x] The embed runs on the same tenant as the host, not a stale one
- [x] The embed settles instead of re-navigating in an auth-handshake loop
- [x] Credit exhaustion handed to the host by the embed opens the SDK credits flow (plan picker, Billing or contact-admin) at page size

---

## Journey 38: Product Tour (7 checkpoints) — `journeys/38-product-tour.spec.ts`

**Source files:** `components/product-tour/product-tour.tsx`, `components/product-tour/tour-steps.ts`, `components/product-tour/tour-targets.ts`, `components/product-tour/tour-tooltip.tsx`, `components/product-tour/tour-runner.tsx`, `components/product-tour/use-tour-completion.ts`, `components/app-sidebar/index.tsx`, `app/_components/app-layout.tsx`, `app/platform/[tenant]/discover/page.tsx`, `components/discover-content-card.tsx`, `app/platform/[tenant]/courses/[course_id]/page.tsx`, `components/content-hero.tsx`, `app/platform/[tenant]/course-content/[course_id]/layout.tsx`, `components/course-outline-sidebar.tsx`, `components/course-content-tabs.tsx`

First-visit react-joyride tour that goes from page to page: Home (admins: Studio, Certificates, Analytics; admins / watchers: the organization
tools; then, for users, a course on Home, which it opens, or Discover) → for admins, the Discover page (filters, a course card, which it opens) → the course's about page (key
facts, About, Syllabus, the button) → when the user can open the course, or enrolls from the tour's Enroll Now, its outline and one step per tab it
really has. Someone who opens a course directly gets that last part alone. Each runs once per user and is
skipped on mobile. Admins get their own version of both. Whether they were seen is stored on the user's metadata
(`public_metadata["skills-product-tour"]`, `["skills-course-tour"]`, and `["skills-admin-product-tour"]`,
`["skills-admin-course-tour"]` for admins); `auth.setup.ts` marks all four there
through the same endpoint so they never block other journeys; `?tour=1` replays them.

- [x] User opens the app with ?tour=1 and the tour starts on Home (Home · 1 of N, no Back), without profile or search steps
- [x] Next on the last Home step opens the next page: a course on Home for a user (About · 1 of N), the Discover page for an admin (Discover · 1 of N)
- [x] Back returns to the previous step
- [x] Admin starts on their tools (Studio, Certificates, Analytics) and reaches the organization tools (sidebar footer) step; a watcher gets the organization tools — skips for a learner
- [x] User walks from Home through Discover and a course's about page into the course (outline, then one step per tab it has); Done saves both tours to the user metadata and the tour does not start again on the next visit
- [x] The close (X) button dismisses the tour and saves it to the user metadata as skipped
- [x] A course opened directly shows the in-course part alone (outline, then only the tabs the course has), saved as public_metadata.skills-course-tour — skips when the user is not enrolled in a course

---

## Journey 39: Agent Lesson Completion (9 checkpoints) — `journeys/39-agent-lesson-completion.spec.ts`

**Source files:** `app/platform/[tenant]/course-content/[course_id]/agent/page.tsx`, `app/platform/[tenant]/course-content/[course_id]/layout.tsx`, `components/course-agent-chat.tsx`, `components/course-outline.tsx`, `components/course-outline-sidebar.tsx`, `components/course-content-header.tsx`, `components/course-admin-shell.tsx`, `components/lesson-completed-dialog.tsx`, `hooks/courses/use-unit-auto-completion.ts`

On a course running agent-based completion (`agent_content_mode` + `enable_agent_based_completion` on the
course, `enable_agent_based_unit_completion` on the tenant) the edX unit no longer completes itself on view:
the learner asks the agent, the agent calls its completion tool, the mentor relays `lesson.completed` to the
page and the outline refreshes to show the tick. The journey authors the unit it completes (Studio, via the
Administration → Authoring link) so the completion is new every run, and deletes it again at the end.
Configured by `SAMPLE_LESSON_COMPLETION_COURSE_ID` and `STUDIO_DOMAIN_URL`; skips when either is unset.
Studio signs in through the edX LMS, which the suite's storage state does not cover, so the test first
starts an LMS session with a token minted from the app's own SSO token request (`e2e/utils/edx-studio.ts`).

- [x] The sample course opens on its Agent tab with the course outline (unit counts) and the Administration tab
- [x] Administration → Authoring links to `<STUDIO_DOMAIN_URL>/course/<course-id>` and opens Studio's course outline in a new tab
- [x] Expanding the subsection in Studio lists its units; Actions → Duplicate on the last unit appends a "Duplicate of …" unit flagged "Unpublished units will not be released"
- [x] The copy is renamed with a timestamped name through the inline display-name editor and the name is saved
- [x] The unit's Publish control opens the "Publish <name>" dialog and confirming publishes it (`is-live`, no Publish control, no unpublished notice)
- [x] Back on the Agent tab, a reload shows the new unit in the outline with an empty completion ring once the chat is ready (host and embed spinners gone, prompt box enabled); the unit total grows by one
- [x] Clicking the new unit puts its usage id in `?unit_id`, fires the `Switched to "<unit>"` toast, updates the unit breadcrumb and `aria-current`, and the agent answers the switch
- [x] Sending "mark this lesson as completed" makes the agent think, use a tool and confirm the completion; the mentor relays a `lesson.completed` message with the unit's usage id, `completion: 1` and display name
- [x] The outline refreshes: the new unit's completion icon becomes the filled check and the completed-unit count grows by one; the unit is deleted from Studio afterwards

---

## Journey 40: Chat Sidebar Close (4 checkpoints) — `journeys/40-chat-sidebar-close.spec.ts`

**Source files:** `components/chat-button.tsx`, `hooks/use-default-mentor.ts`, `app/_components/app-layout.tsx`

The chat launcher embeds the tenant's default agent through `agent-ai` with `showclosebutton`, so the
mentor renders its own Close (X) button. The button lives inside the mentor iframe and only posts
`{ closeEmbed: true, collapseSidebarCopilot: true }`; the host hides the sidebar and restores the launcher.
Skips when the launcher is not shown (mentor sidebar hidden on the tenant).

- [x] The "Open chat assistant" launcher on home opens the chat sidebar (launcher hidden) with one `agent-ai` element on the host tenant, flagged `showclosebutton`
- [x] The sidebar embeds the resolved agent: the iframe points at `/platform/<tenant>/<mentor>` and carries `show-close-button=true`
- [x] Clicking the agent's Close chat (X) button inside the embed hides the chat sidebar and brings the launcher back
- [x] Reopening from the launcher shows the same agent again with its close button

---

## Journey 41: Certificates (admin) (9 checkpoints) — `journeys/41-certificates-admin.spec.ts`

**Source files:** `app/platform/[tenant]/certificates/page.tsx`, `app/platform/[tenant]/certificates/[credential_id]/page.tsx`, `app/certificates/page.tsx`, `app/certificates/[credential_id]/page.tsx`, `app/credentials/[credential_id]/page.tsx`, `components/app-sidebar/index.tsx`, `components/certificates/certificates-list.tsx`, `components/certificates/credential-detail.tsx`, `components/certificates/credential-form-dialog.tsx`, `components/certificates/catalog-item-picker.tsx`, `components/certificates/issue-certificate-dialog.tsx`, `components/certificates/user-picker.tsx`, `components/certificates/issued-certificates-table.tsx`, `components/certificates/revoke-certificate-dialog.tsx`, `components/certificates/delete-credential-dialog.tsx`, `components/certificates/certificate-ui.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/certificates-section.tsx`, `app/platform/[tenant]/course-content/[course_id]/instructor/_components/instructor-dashboard.tsx`, `hooks/certificates/use-certificates-admin-access.ts`, `hooks/use-debounced-value.ts`, `services/credentials.ts`, `services/platform.ts`, `utils/certificates.ts`, `components/certificates/certificate-card.tsx`, `components/certificates/public-certificate.tsx`, `constants/global.ts`, `providers/index.tsx`, `hooks/certificates/use-certificate-facets.ts`, `components/discover-filter-drawer.tsx`, `components/discover-facets-filter.tsx`, `components/certificates/public-certificate-page.tsx`, `lib/utils/certificate-seo.ts`, `lib/certificate-social-image.tsx`, `app/certificates/[credential_id]/opengraph-image.tsx`, `app/certificates/[credential_id]/twitter-image.tsx`, `app/credentials/[credential_id]/opengraph-image.tsx`, `app/credentials/[credential_id]/twitter-image.tsx`, `app/platform/[tenant]/credentials/[credential_id]/page.tsx`

Platform and department admins get a Certificates entry in the sidebar (beside Studio and Analytics) that
opens `/platform/<tenant>/certificates`: the tenant's certificate definitions (DM credentials). A certificate
is created with a name, type, issuer and auto-issue signal and attached to courses and/or programs (fixed
once created); its page lists where it is earned and every issued copy, with Issue (one learner through the
single endpoint, several through the bulk one, learners picked from the platform directory since the API
takes usernames) and Revoke (reason required). Deleting a certificate is refused while active copies exist.
The same issuing is reachable from a course's Administration area (Certificates section). Every issued
copy has a public link (`/certificates/<id>`, alias `/credentials/<id>`) that anyone can open without
signing in, backed by DM's anonymous assertion lookup, until the copy is revoked. Writing
checkpoints create a timestamped certificate and delete it again; all skip for non-admin accounts.

- [x] Sidebar shows a Certificates entry to platform / department admins (between Studio and Analytics) that opens /platform/<tenant>/certificates
- [x] Certificates page shows the tenant's certificates as cards (a miniature of the certificate as a learner receives it, type, name, attachments; the card opens the certificate, where it is edited or deleted) or the empty state, with search and a Create certificate button
- [x] Create Certificate dialog offers name, description, a type (Course certificate or Program certificate), the auto-issue signal and a picker for the courses or programs that type attaches to (switching the type swaps the picker), with no issuer or badge image to fill in; Create Certificate stays disabled until it is filled and Cancel closes it
- [x] Creating a certificate attached to a course adds it to the list; its page shows the type, where it is earned, an empty issued list and an enabled Issue button; Delete removes it
- [x] Issue certificate dialog pre-selects the only attachment, finds a learner in the platform directory, issues it (success summary) and the copy appears Active; Revoke needs a reason and marks the copy Revoked with the reason
- [x] Course Administration → Certificates section lists the certificates attached to the course with their issued copies, an Issue button each, a Create certificate button and a link to all certificates (or the no-certificate notice)
- [x] Certificates page filters the cards from a Discover-style sidebar (Type, Course, Program, Pathway and Awarded facets with counts and a term search; a Filter drawer on small screens), shows the selection as removable chips with Clear filters
- [x] An issued copy's public link (View public certificate, /certificates/<id> and its /credentials/<id> alias) shows the certificate with the organisation logo, the course and a Verified badge to a signed-out visitor, without the app chrome; someone signed in here is taken to the same certificate inside the app (/platform/<tenant>/credentials/<id>); once revoked it shows Certificate not found
- [x] A shared certificate link is ready for social networks and search: canonical /certificates URL, Open Graph and Twitter tags with a generated 1200x630 certificate image, indexable while valid, plus Share on LinkedIn / Facebook / X buttons; Add to LinkedIn Profile is offered only inside the app, to people signed in here

---

## Journey 42: Native Studio (8 checkpoints) — `journeys/42-native-studio.spec.ts`

**Source files:** `app/platform/[tenant]/studio/page.tsx`, `app/platform/[tenant]/studio/layout.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/layout.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/details/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/outline/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/configuration/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/instructor/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/gradebook/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/analytics/page.tsx`, `app/platform/[tenant]/studio/courses/[course_id]/monetization/page.tsx`, `app/studio/page.tsx`, `components/studio/studio-home.tsx`, `components/studio/studio-access-guard.tsx`, `components/studio/studio-course-shell.tsx`, `components/studio/course-details-form.tsx`, `components/studio/studio-frame.tsx`, `components/studio/program-creation-modal.tsx`, `components/course-creation/course-creation-form.tsx`, `components/course-creation/course-creation-modal.tsx`, `components/app-sidebar/index.tsx`, `hooks/course-creation/use-course-creation.ts`, `services/studio.ts`, `utils/studio.ts`, `components/studio/tags-input.tsx`, `components/studio/studio-content-filter.tsx`, `components/studio/audience-select.tsx`, `hooks/studio/use-studio-asset-upload.ts`, `components/discover-facets-filter.tsx`, `components/discover-filter-drawer.tsx`, `hooks/discover/use-discover.ts`, `components/nav-bar.tsx`

- [x] Admin's sidebar Studio entry opens /platform/<tenant>/studio inside the LMS (no new tab); the navbar title reads "Studio"
- [x] Courses view lists the tenant's courses as catalog cards beside the filters (Content checkboxes for Courses / Programs above the catalog's facets); searching narrows the grid and a term with no match shows the no-match state
- [x] Create Course opens the creation dialog with the course name and description fields; Cancel closes it
- [x] Checking Programs in the Content filter lists both types (?content=courses,programs); unchecking Courses leaves programs only, with the last box locked; program cards open /programs/<program_id>; Create Program derives the program ID from the name and Cancel closes it
- [x] Opening a course card lands on /studio/courses/<course-id>/details inside the Studio course shell: Studio breadcrumb and the section nav (Details, Outline, Grades, Settings) with Details active
- [x] The details form shows every Schedule & Details section (basic info, schedule, pacing, language, metadata, introducing the course, learning outcomes, instructors, requirements, agent & content mode) with Save disabled; an edit enables Save and Discard Changes reverts it
- [x] Outline embeds Studio: the frame enters through the edX SSO login with a one-time code redirecting to the course page on the Studio host
- [x] Settings shows the course configuration (credentials + advanced settings) inside Studio; the Studio breadcrumb returns to the Studio home

---

## Journey 43: Course and Program Purchase (12 checkpoints) — `journeys/43-course-and-program-purchase.spec.ts`

**Source files:** `app/platform/[tenant]/courses/[course_id]/page.tsx`, `hooks/courses/use-course-detail.ts`, `hooks/use-purchase-return.ts`, `utils/monetization.ts`, `components/content-hero.tsx`, `app/_components/monetization-wrapper.tsx`, `app/platform/[tenant]/programs/[program_id]/page.tsx`, `app/platform/[tenant]/programs/[program_id]/_components/program-hero.tsx`, `app/platform/[tenant]/course-content/[course_id]/layout.tsx`, `components/error-page-content.tsx`

The signed-in account is the buyer. Every access check, checkout and the Stripe Checkout page are mocked,
and a safety net aborts any other write to billing, Stripe or an enrollment, so nothing is bought. Skipped
when the tenant does not monetize (`enable_monetization` off), and per checkpoint when there is no enrolled
course, no program on Profile › Programs, or no stored email for a return from Stripe.

- [x] A paywalled course (its access check answers 402 with one 10 USD one-time plan) offers Purchase Now as its hero action and shows $10 as the Price in its Key facts; the access check names this course
- [x] Purchase Now opens the plan picker titled with the plan (Full Access) and offering access to the item by name; Pay posts the checkout for this course with the plan and the course page as success and cancel URLs, then leaves for Stripe Checkout (stubbed)
- [x] A refused checkout keeps the buyer on the course with the plan picker open and Pay usable, saying "Couldn't start checkout. Try again." and never the backend's own words
- [x] A paywalled course with no plan to buy shows no Price, and Purchase Now says "This isn't available to buy right now." instead of opening the plan picker
- [x] Back from signing in with `?trigger_cta=1`, a paywalled course opens the plan picker by itself and drops the parameter from the address
- [x] Back from Stripe (the buyer's own email, `platform_key` and `subscription_id` in the address), the course confirms the purchase by the course name once billing grants access, and drops the three parameters
- [x] A paywalled program offers Purchase Now; billing names it by its key (`program-v1:<org>+<id>`), and Pay in the plan picker posts the checkout for that key with the program page as success and cancel URLs, then leaves for Stripe Checkout (stubbed)
- [x] A paywalled program with no plan to buy says "This isn't available to buy right now." on Purchase Now and opens no plan picker
- [x] Back from signing in with `?trigger_cta=1`, a paywalled program opens the plan picker by itself and drops the parameter from the address
- [x] Stripe's return to the program's key URL (`/programs/program-v1:<org>+<id>`) lands on the program's own URL with the query kept, confirms the purchase and drops the checkout parameters
- [x] Opening a paywalled course's content (Progress) shows a closable plan picker over it; Close lands on `/error/402` for the tenant with Payment Required
- [x] A checkout refused because the buyer already has access (billing names their subscription) says "You already have access to this course." and keeps the plan picker open

---

## Journey 44: Selling Courses and Programs (8 checkpoints) — `journeys/44-selling-courses-and-programs.spec.ts`

**Source files:** `app/platform/[tenant]/course-content/[course_id]/monetization/page.tsx`, `app/platform/[tenant]/course-content/[course_id]/layout.tsx`, `components/course-admin-shell.tsx`, `hooks/use-can-sell-items.ts`, `app/platform/[tenant]/programs/[program_id]/page.tsx`, `app/platform/[tenant]/analytics/layout.tsx`, `app/platform/[tenant]/analytics/monetization/page.tsx`, `utils/localstorage.ts`

Stripe's status and onboarding, the item's paywall and prices, and the billing figures are mocked, and the
same safety net aborts any other write. Skipped when the tenant does not monetize, and per checkpoint when
the viewer is not offered the page (the course admin nav's Monetization, the program's Monetization tab,
Analytics › Monetization) or has no course or program to open.

- [x] Course admin nav › Monetization: while the organization's Stripe account cannot take payments, its owner gets Sell Access to this Course with an enabled Configure Stripe
- [x] While Stripe is not connected, a seller who is not the organization's owner is told Stripe isn't connected for this organization yet (ask the owner), with no Configure Stripe
- [x] Once Stripe is ready, an unpriced course opens on Sell Access to this Course with the price form, and the Sell Access switch is off, disabled and locked ("Add a price to start selling.")
- [x] Sellers (admins who may sell, in instructor mode, on the program's own tenant) get a Monetization tab on the program; while Stripe is not connected the owner gets Sell Access to this Program with Configure Stripe
- [x] Configure Stripe starts the Stripe onboarding with this program page plus `stripe_return=1` as its return and refresh URLs; back from Stripe the Monetization tab reopens, "Stripe is connected. Set a price to start selling." shows, `stripe_return` is dropped and the price form is offered with selling locked
- [x] A fresh load of `/analytics/monetization` stays on the Monetization tab and shows the billing figures (Total Revenue, Total Sales, Active Paywalls, Total Subscribers, Configured Paywalls and Subscribers lists) without the analytics filter bar
- [x] Analytics opens on Overview with the filter bar; the Monetization tab moves to `/analytics/monetization`, hides the filter bar and shows the billing figures
- [x] Stripe's return to the course Monetization page (a fresh load with `stripe_return=1`, platform permissions held back) stays on the page, shows "Stripe is connected. Set a price to start selling.", drops `stripe_return` and offers the price form with selling locked

---

> **Note:** `auth.setup.ts` runs before all journeys to set up authentication. It is not a user journey.

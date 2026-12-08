# docs: add an end-user guide for the LMS, with screenshots of every area

## Summary

This PR adds `docs/user-guide/`: a complete guide to the LMS for **learners**, **course staff** and **organization admins**. It has an index plus 14 topic pages, and 109 screenshots taken on the production deployment (`lms.ibl.ai`) in the `demo-org-1` tenant.

The PR is documentation only: no application code, config or tests change.

## What's included

```
docs/user-guide/
├── README.md                     # index: roles, navigation map, table of contents
├── 01-getting-started.md         # sign-in, layout, header, Admin/User mode, credits, org switching
├── 02-home.md                    # dashboard
├── 03-discover.md                # catalog, search, filters, Courses/Programs/Pathways shortcuts
├── 04-course-pages.md            # course About/Syllabus, enrolling, program and pathway pages
├── 05-course-content.md          # course player and its tabs, including the Agent tab
├── 06-course-administration.md   # Administration tab (grades, membership, cohorts, extensions, attempts, certificates, reports, analytics, settings)
├── 07-studio.md                  # creating courses and programs, Details, Agent & Content Mode, Outline
├── 08-certificates.md            # define, issue, revoke, public certificate page
├── 09-analytics.md               # 10 analytics pages, including Cost, Audit and Data Reports
├── 10-profile.md                 # all 13 profile sections
├── 11-notifications.md           # inbox, alert templates, sending notifications
├── 12-organization-admin.md      # organization panel: Organization, Management (RBAC), Invites, Onboarding, Apps, Secrets, Network, Billing, Memory, Advanced
├── 13-ai-assistant.md            # chat panel
├── 14-reference.md               # URL map, error pages, glossary
└── images/<section>/*.jpg        # 109 screenshots
```

| Section               | Page                          | Screenshots |
| --------------------- | ----------------------------- | ----------: |
| Sign-in and layout    | `01-getting-started.md`       |           7 |
| Home                  | `02-home.md`                  |           1 |
| Discover              | `03-discover.md`              |           7 |
| Course pages          | `04-course-pages.md`          |           5 |
| Course player         | `05-course-content.md`        |          10 |
| Course administration | `06-course-administration.md` |          10 |
| Studio                | `07-studio.md`                |           8 |
| Certificates          | `08-certificates.md`          |           5 |
| Analytics             | `09-analytics.md`             |          16 |
| Profile               | `10-profile.md`               |          14 |
| Notifications         | `11-notifications.md`         |           4 |
| Organization admin    | `12-organization-admin.md`    |          19 |
| AI assistant          | `13-ai-assistant.md`          |           1 |
| Error pages           | `14-reference.md`             |           2 |
| **Total**             |                               |     **109** |

Each page says how to reach the screen (sidebar item and URL), describes what is on it, and gives step-by-step instructions for the main tasks. Pages link to each other wherever one setting affects another screen, for example Advanced › Dashboard Courses → Home.

## How the content was produced

- **Source of truth.** Pages describe what the production UI shows, read from the live app. Field names, tooltips and descriptions were checked against the rendered page text. Advanced-settings descriptions come from the SDK strings in `@iblai/web-utils` and `@iblai/web-containers`, so they match the in-app ⓘ tooltips.
- **One page from code.** The program detail page couldn't be loaded on production (see follow-up 1), so `04-course-pages.md#program-pages` is written from `app/platform/[tenant]/programs/[program_id]/page.tsx`.
- **Personal data masked.** Before each screenshot, personal data in the page was rewritten client-side:
  - user names show as "Demo Admin"
  - emails show as `user@example.com`
  - audit-log IP addresses show as `203.0.113.10`, a documentation-only range
  - customer organization names in the org picker are relabelled
  - the admin's job title and bio are replaced with neutral text

  No real names, emails or customer organizations appear in the images. The header avatar shows the account's profile picture, a generic cube image, not the admin's initials.

- **Nothing changed on the tenant.** No notifications, invites, posts or chat messages were sent, and no settings were saved. Dialogs were opened for their screenshot, then cancelled.
- **English dates.** The capture browser runs in French, so dates were forced to the `en-US` format before the affected screens were captured. For native date inputs, which the browser draws itself, the en-US text was rendered in the app's own font and composited into the image.
- **Image format.** JPEG, mostly 1456 × 829 (three are 1512 × 805, and the sign-in page is 1440 × 900), about 30–100 KB each; 6.5 MB in total.

## Not covered

| Area                               | Why                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------- |
| Program detail page (screenshot)   | The page never loads on production (follow-up 1). Documented from code. |
| Pathway detail page                | `demo-org-1` has no pathways                                            |
| AI chat responses                  | No messages were sent, to avoid spending tenant credits                 |
| Signed-out public certificate view | A signed-in browser is redirected to the in-app view, which is captured |
| Mobile layout, product tour        | Out of scope for this pass                                              |

## Follow-ups found while documenting

These are **not fixed in this PR**. They are listed so they can become separate issues.

1. **Program pages redirect to 403.** Opening an enrolled program (`/platform/demo-org-1/programs/INTERMEDIATEALGEBRA2E`) spins, then redirects to `/error/403`. The request it waits on is `dm/api/search/personalized-catalog/<user>/?…&program_id=…`; its CORS preflight was still pending after 18 seconds. `app/platform/[tenant]/programs/[program_id]/page.tsx` (around lines 600–606) sends both "no result" and any thrown error to the 403 page, so a timeout looks like a permission denial.
2. **Blank 403 page after a client-side redirect.** After the `router.push` in (1), `/error/403` renders an empty root container. Loading the same URL directly renders the error page correctly (`app/error/[code]/page.tsx` and `components/error-page-content.tsx`).
3. **Admin tab deep link ignores `section`.** `/course-content/<id>/instructor?section=analytics` opens the Overview section, not Analytics. Selecting Analytics in the menu goes to `/course-content/<id>/analytics`.
4. **Profile and admin views disagree.** Profile › History and Profile › Overview show 0 conversations, while Analytics › Transcripts lists 6 conversations by the same user in the same period.
5. **Discover keeps stale filters.** Selecting Discover in the sidebar after the Pathways or Courses shortcut keeps the _Pathways_ / _Enrolled_ chips, while the URL is plain `/discover`.
6. **Smaller UI issues:**
   - Analytics › Cost › Usage & latency: the "Spend over time" y-axis labels every tick `$0.00`, because the precision is too low for sub-cent values.
   - The sidebar says **Costs** while the analytics tab says **Cost**.
   - Studio's course menu: the **Certificates** item has no icon.
   - The Syllabus tab is empty for a course the user isn't enrolled in.
   - Dates follow the browser locale (for example _8 déc._) inside the English interface.

## Changes after review

- **Public certificate address.** `08-certificates.md` now gives `/certificates/<id>` as the shareable, sign-in-free page, and `/platform/<tenant>/credentials/<id>` as the in-app copy for signed-in users. The URL map is updated to match.
- **Environment Variables.** Described with the app's own banner text: an agent uses a key by name without ever seeing it.
- **Enrolling.** Enrolling shows a toast and opens the course player straight away, rather than changing the button.
- **Agent tab.** `05-course-content.md` has a new Agent tab section and screenshot, taken on _Foundations of Generative AI_ with agent content mode on. The tab table now says when each tab appears, and **Access Course** is documented as opening `/agent` in agent content mode. The README and URL map list the Agent tab.
- **Creating a course.** The dialog shows _Course created successfully._ with **Close** and **Continue in Studio**.
- **Outline.** Documented as edX Studio's own course page, embedded, where units can be edited directly.
- **Wording fixes:**
  - the Cohorts tile shows a count when on
  - the `?section=` values, and the separate `/gradebook`, `/analytics` and `/configuration` pages
  - student key
  - Analytics › Costs
  - AI & data
  - Date range
  - Records
  - agent's recommendations
  - full `/platform/<tenant>/analytics/…` paths
  - the API and Monetization menu items
- **Screenshots.**
  - Eleven screenshots showed French dates. Nine were retaken in the en-US format; in the other two (Studio course details and Extensions), the native date inputs were replaced.
  - The "BM" header initials were replaced with the account's avatar image in every screenshot.

## Test plan

- [x] Every markdown image path resolves to a file, and every file under `images/` is referenced (109 of 109). Checked with a script.
- [x] Every relative `.md` link and `#anchor` resolves, using GitHub's heading-slug rules.
- [x] `pnpm prettier --write docs/user-guide/*.md` applied.
- [x] Screenshots checked by eye for unmasked personal data.
- [ ] Reviewer: open `docs/user-guide/README.md` in the GitHub file view and click through a few pages. Check that the images render and the tables are readable.
- [ ] Reviewer: spot-check that a few screenshots match current production. The UI can drift after this capture.

## Impact

- **No code changes.** Build, lint, typecheck and unit tests are unaffected.
- **E2E coverage:** no user-facing behaviour changed, so `e2e/coverage.json` and `e2e/COVERAGE.md` need no update.
- **Repository size:** about 6.5 MB of JPEGs added under `docs/user-guide/images/`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

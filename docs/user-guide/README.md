# ibl.ai LMS — User Guide

This guide covers every area of the ibl.ai LMS. It is written for the three groups who use it day to day: **learners**, **instructors and course staff**, and **organization administrators**.

In the LMS, learners find courses, programs and pathways, take courses by reading units or by learning with an AI agent, and build a record of their skills and certificates. Course teams create and run courses, and administrators manage the organization. Use it in a browser at [lms.ibl.ai](https://lms.ibl.ai), or install the app:

- **Computer**: [macOS or Windows](../DOWNLOADS.md)
- **Phone or tablet**: [iOS](https://apps.apple.com/us/app/agentic-lms/id6726998914) or [Android](https://play.google.com/store/apps/details?id=ai.ibl.skillsai)

The LMS is open source. To run or change it yourself, see the [developer README](../../README.md).

Unless noted below, every screenshot comes from the production deployment at `lms.ibl.ai`, in the `demo-org-1` tenant ("Demo Org"), signed in as a tenant administrator. Personal data in the screenshots was replaced with placeholders before capture: names show as "Demo Admin", emails as `user@example.com`, and IP addresses as `203.0.113.10`. The screenshots about selling and buying a course come from a separate test deployment and organization (_JoetibTest2_), connected to a Stripe test account, so their web addresses differ from yours. The screenshots about creating an assessment come from a third organization on production, and some are taken in the OS at `os.ibl.ai`. Its name, the author of the changes and the agent's picture were replaced or covered after capture. The screenshots about reviewing assessment results come from the _JoetibTest2_ test organization too. Learners' names and emails, and the reason given for a changed score, were replaced with examples, and the agent's picture was covered. The screenshots of the learner profile page and the workspace set-up come from the _Higher Education_ organization.

## How the LMS is organized

Each organization (a _tenant_) has its own space at:

```
https://lms.ibl.ai/platform/<tenant-key>/...
```

For example, the Demo Org home page is `https://lms.ibl.ai/platform/demo-org-1/home`. One account can belong to several organizations. You switch between them from the profile menu (see [Getting started](01-getting-started.md#switching-organizations)).

## Roles

| Role                                         | What they can do                                                                                                                                                                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Learner** (User)                           | Browse the catalog, enroll, take courses, join discussions, track progress and grades, earn and share certificates, chat with AI agents, and manage their own profile, memory and privacy.                                                                |
| **Course staff** (Staff / Admin on a course) | Everything a learner can do, plus the **Administration** tab inside a course: grades, membership, cohorts, due-date extensions, problem attempts, certificates, reports, analytics and course settings. With permission to sell, also the course's price. |
| **Organization admin**                       | Everything above, plus **Admin mode**: Studio (create and edit courses and programs), Certificates, organization-wide Analytics, Notifications and alerts, Invites, user and permission Management, Secrets, Billing and Advanced settings.               |

**Watchers** follow particular groups of learners. On top of what a learner can do, they see some [analytics](09-analytics.md).

Admins can switch the header toggle between **User** and **Admin**. User mode shows exactly what a learner sees. See [Admin mode and User mode](01-getting-started.md#admin-mode-and-user-mode).

## Navigation map

| Sidebar item  | Mode                         | Opens                                                                      | Guide page                                                           |
| ------------- | ---------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Home          | Both                         | Personal dashboard                                                         | [Home](02-home.md)                                                   |
| Courses       | Both                         | Catalog filtered to _Courses · Enrolled_                                   | [Discover](03-discover.md)                                           |
| Programs      | Both                         | Catalog filtered to _Programs · Enrolled_                                  | [Discover](03-discover.md)                                           |
| Pathways      | Both                         | Catalog filtered to _Pathways · Enrolled_                                  | [Discover](03-discover.md)                                           |
| Discover      | Both                         | Full catalog with search and filters                                       | [Discover](03-discover.md)                                           |
| Studio        | Admin                        | Course and program authoring                                               | [Studio](07-studio.md)                                               |
| Certificates  | Admin                        | Certificate definitions, issuing and revoking                              | [Certificates](08-certificates.md)                                   |
| Analytics     | Admin                        | Organization analytics (expands into its sub-pages)                        | [Analytics](09-analytics.md)                                         |
| Gradebook     | Both                         | Profile › Gradebook                                                        | [Profile](10-profile.md#gradebook)                                   |
| Credentials   | Both                         | Profile › Education › Credentials                                          | [Profile](10-profile.md#credentials)                                 |
| Skills        | Both                         | Profile › Education › Skills                                               | [Profile](10-profile.md#skills)                                      |
| Notifications | Both                         | Notification inbox (admins also get Alerts and a composer)                 | [Notifications](11-notifications.md)                                 |
| Invites       | Admin                        | Invite users, or invite users to courses and programs                      | [Organization administration](12-organization-admin.md#invites)      |
| Management    | Admin                        | Users, groups, roles, policies, teams, alerts, applications                | [Organization administration](12-organization-admin.md#management)   |
| Secrets       | Admin                        | LLM keys, service keys, environment variables                              | [Organization administration](12-organization-admin.md#secrets)      |
| Monetization  | Admin, or permission to sell | Stripe, sales totals and the items on sale, when the organization can sell | [Organization administration](12-organization-admin.md#monetization) |
| Advanced      | Admin                        | Organization feature flags and integrations                                | [Organization administration](12-organization-admin.md#advanced)     |
| Support       | Both                         | Opens the ibl.ai documentation site                                        | —                                                                    |

The chat-assistant launcher on the right edge of every page opens the AI agent. See [AI assistant](13-ai-assistant.md).

## Contents

1. [Getting started](01-getting-started.md): signing in, the Start screen and onboarding, the app layout, header controls, modes, organizations, credits
2. [Home](02-home.md): the personal dashboard
3. [Discover](03-discover.md): the catalog, search, filters, and the Courses, Programs and Pathways shortcuts
4. [Course pages](04-course-pages.md): course About and Syllabus, enrolling, buying a course, program and pathway pages
5. [Taking a course](05-course-content.md): the course player and its Agent, Course, Progress, Dates, Discussions, Learning Info and Instructors tabs, plus bookmarks and timed exams
6. [Course administration](06-course-administration.md): the Administration tab for course staff, including selling a course
7. [Studio](07-studio.md): creating and editing courses and programs
8. [Certificates](08-certificates.md): defining, issuing, revoking, sharing and verifying certificates
9. [Analytics](09-analytics.md): organization-wide analytics and data reports
10. [Profile](10-profile.md): personal profile, records, purchases, AI memory, usage, privacy and security, and your learner profile with skills, pathways and public profile
11. [Notifications](11-notifications.md): inbox, alert templates and sending notifications
12. [Organization administration](12-organization-admin.md): organization settings, management (RBAC), invites, onboarding, secrets, network, billing, monetization, memory and advanced settings
13. [AI assistant](13-ai-assistant.md): the chat assistant panel
14. [Reference](14-reference.md): URL map, error pages and glossary
15. [Creating an assessment](15-assessments.md): an AI agent that asks questions, grades the answers and completes the unit
16. [Reviewing assessment results](16-assessment-results.md): the scores, feedback and rubric points under a course's Grades, and how to change a score

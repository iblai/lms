# Reference

## URL map

Every tenant page lives under `https://lms.ibl.ai/platform/<tenant>/`.

| Path                                                    | Page                                                                                                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `home`                                                  | [Home](02-home.md)                                                                                                                                                           |
| `discover`                                              | [Discover](03-discover.md). Accepts `q`, `content`, `enrolled` and other filter parameters.                                                                                  |
| `courses/<course-id>`                                   | [Course About page](04-course-pages.md)                                                                                                                                      |
| `programs/<program-id>`                                 | [Program page](04-course-pages.md#program-pages)                                                                                                                             |
| `pathways/<pathway-id>`                                 | [Pathway page](04-course-pages.md#pathway-pages)                                                                                                                             |
| `course-content/<course-id>/agent`                      | [Course player](05-course-content.md), Agent tab                                                                                                                             |
| `course-content/<course-id>/course`                     | [Course player](05-course-content.md), Course tab                                                                                                                            |
| `course-content/<course-id>/progress`                   | Progress tab                                                                                                                                                                 |
| `course-content/<course-id>/dates`                      | Dates tab                                                                                                                                                                    |
| `course-content/<course-id>/discussion`                 | Discussions tab                                                                                                                                                              |
| `course-content/<course-id>/learning-info`              | Learning Info tab                                                                                                                                                            |
| `course-content/<course-id>/instructors`                | Instructors tab                                                                                                                                                              |
| `course-content/<course-id>/instructor?section=…`       | [Administration tab](06-course-administration.md)                                                                                                                            |
| `course-content/<course-id>/gradebook`                  | Administration › Grades                                                                                                                                                      |
| `course-content/<course-id>/analytics`                  | Administration › Analytics                                                                                                                                                   |
| `course-content/<course-id>/configuration`              | Administration › Settings                                                                                                                                                    |
| `course-content/<course-id>/monetization`               | [Administration › Monetization](06-course-administration.md#monetization)                                                                                                    |
| `studio`                                                | [Studio home](07-studio.md)                                                                                                                                                  |
| `studio/courses/<course-id>/details`                    | Studio › Details                                                                                                                                                             |
| `studio/courses/<course-id>/outline`                    | Studio › Outline                                                                                                                                                             |
| `certificates`                                          | [Certificates list](08-certificates.md)                                                                                                                                      |
| `certificates/<certificate-id>`                         | Certificate detail                                                                                                                                                           |
| `credentials/<credential-id>`                           | A certificate inside the app, for signed-in users. The [public page](08-certificates.md#the-public-certificate-page) is `/certificates/<credential-id>`, outside any tenant. |
| `analytics`                                             | [Analytics overview](09-analytics.md)                                                                                                                                        |
| `analytics/users`                                       | Analytics › Users                                                                                                                                                            |
| `analytics/courses`, `analytics/courses/<course-id>`    | Analytics › Courses, and course detail                                                                                                                                       |
| `analytics/programs`, `analytics/programs/<program-id>` | Analytics › Programs, and program detail                                                                                                                                     |
| `analytics/topics`                                      | Analytics › Topics                                                                                                                                                           |
| `analytics/transcripts`                                 | Analytics › Transcripts                                                                                                                                                      |
| `analytics/memory`                                      | Analytics › Memory                                                                                                                                                           |
| `analytics/financial`                                   | Analytics › Costs                                                                                                                                                            |
| `analytics/audit`                                       | Analytics › Audit                                                                                                                                                            |
| `analytics/monetization`                                | [Analytics › Monetization](09-analytics.md#monetization)                                                                                                                     |
| `analytics/reports`                                     | Analytics › Data Reports                                                                                                                                                     |
| `notifications`                                         | [Notifications](11-notifications.md)                                                                                                                                         |
| `profile`                                               | [Profile](10-profile.md)                                                                                                                                                     |

## Error pages

When something goes wrong, the LMS shows an error page. Each one has **Back to Home** and **Contact Support** buttons. **Contact Support** emails the organization's support address, set under [Organization › Support](12-organization-admin.md#organization).

| Code    | Title                   | When you see it                               |
| ------- | ----------------------- | --------------------------------------------- |
| **401** | Authentication Required | You need to sign in to view the page          |
| **402** | Payment Required        | The content needs a purchase or a paid plan   |
| **403** | Unauthorized Resource   | You don't have access to this page or content |
| **404** | Page Not Found          | The page doesn't exist or has moved           |

![403 error page](images/14-misc/error-403.jpg)

![404 error page](images/14-misc/error-404.jpg)

## Glossary

| Term                              | Meaning                                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Tenant / Organization**         | An isolated LMS space with its own users, catalog and settings, identified by a key such as `demo-org-1`                                  |
| **Course**                        | A unit of learning with sections, subsections and units, delivered through the course player                                              |
| **Program**                       | A series of courses taken together, optionally leading to a program credential                                                            |
| **Pathway**                       | A guided sequence of learning content towards a skill or role                                                                             |
| **Section / Subsection / Unit**   | The three levels of a course outline. Graded work lives in subsections.                                                                   |
| **Self-paced / Instructor-paced** | Whether learners set their own pace, or follow release and due dates set by the course team                                               |
| **Agent**                         | An AI assistant (mentor) that chats with learners, either organization-wide or attached to a course                                       |
| **Assessment**                    | A unit where an AI agent asks questions, grades the answers and marks the unit complete. See [Creating an assessment](15-assessments.md). |
| **Credential / Certificate**      | Proof of achievement issued to a learner, with a public, verifiable page                                                                  |
| **Credits**                       | The organization's balance for AI usage                                                                                                   |
| **RBAC**                          | Role-based access control. Roles bundle permissions, policies grant roles to users or groups on resources.                                |
| **Cohort**                        | A group of learners within a course, for discussions and cohort-specific content                                                          |
| **Admin mode / User mode**        | The header toggle that shows or hides admin tools for organization admins                                                                 |

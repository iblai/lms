# Course administration

**Course player › Administration** · `/platform/<tenant>/course-content/<course-id>/instructor?section=<section>`

`<section>` is one of `overview`, `membership`, `cohorts`, `extensions`, `attempts`, `certificates` or `reports`. Grades, Analytics and Settings have their own addresses: `…/gradebook`, `…/analytics` and `…/configuration`.

The **Administration** tab appears in the course player for course staff and organization admins. It brings together everything you need to run a course without leaving the LMS. The same tools are also available from [Studio](07-studio.md), in a course's left-hand menu.

The left-hand menu has three groups:

- **Learners**: Grades, Membership, Cohorts, Extensions, Attempts, Certificates
- **Insights**: Reports, Analytics
- **Course**: Settings, Authoring (opens the course in edX Studio in a new tab)

## Overview

![Administration overview](images/06-course-administration/overview.jpg)

The Overview shows four summary tiles:

- **Enrolled learners**: active enrollments
- **Course team**: team size, for example _1 admin · 1 staff_
- **Cohorts**: the number of cohorts when cohorts are on, otherwise _Off_
- **Graded subsections**: the number of graded subsections, with the course pass mark

Below the tiles are **Quick links** to Grades, Analytics, Settings and Authoring.

## Grades

The gradebook for every learner, with one column per graded subsection and a **Total**.

![Grades](images/06-course-administration/grades.jpg)

- Search by username, email or student key.
- **Filters**: narrow the list of learners.
- **Percent / Absolute**: show scores as percentages or raw points.
- The badges at the top show the grading policy, for example _Homework · 50%_ and _Final Exam · 50%_.

## Membership

![Membership](images/06-course-administration/membership.jpg)

### Enrollment

Enroll or unenroll learners in bulk:

1. Enter email addresses or usernames in **Learners**, one per line or comma-separated.
2. Choose the **Action**: **Enroll** or **Unenroll**.
3. Optionally tick:
   - **Auto-enroll when they sign up**, for people who don't have an account yet
   - **Notify by email**
4. Select **Enroll** (or **Unenroll**).

### Course team

Add people to the course team by email or username, choose their role (for example **Staff**), and select **Add**. Staff can view and manage the course but cannot change the team. Select **Remove** to take someone off the team.

### Discussion roles

Choose who moderates and administers the course discussions (for example **Moderator**). Add people by email or username.

## Cohorts

Cohorts split learners into groups for discussions and cohort-specific content. Turn on the **Disabled / Enabled** switch to create cohorts and assign learners to them.

![Cohorts](images/06-course-administration/cohorts.jpg)

## Extensions

Give one learner more time on a subsection, or take an extension back.

![Due date extensions](images/06-course-administration/extensions.jpg)

1. Enter the **Learner** (email or username).
2. Choose the **Subsection**.
3. Pick the **New due date**.
4. Select **Extend due date**. **Reset to course due date** removes an extension instead.

Under **Current extensions**, look up existing extensions with **Show learner's extensions** or **Show subsection extensions**.

## Attempts

![Problem attempts](images/06-course-administration/attempts.jpg)

- **Learner**: enter an email or username and select **Find progress page**. That learner's progress page opens in a new tab.
- **Problem attempts**: act on one learner's attempts at a single problem. Paste the problem's location ID from Studio (`block-v1:…type@problem+block@…`), then choose:
  - **Reset attempts**
  - **Delete learner state**
  - **Rescore**
  - **Override score** (enter the new score in **Score override** first)
- **Course-wide actions**: **Reset attempts for all learners** and **Rescore for all learners**. These run in the background and appear under Reports › Pending tasks.

## Certificates

Lists the certificates attached to this course and who has been issued each one.

![Course certificates](images/06-course-administration/certificates.jpg)

- Each certificate card shows its type and how it is earned, for example _Course certificate · When the learner passes the course_.
- **Manage** opens the certificate definition. **Issue** awards it to learners by hand.
- The table lists each holder, what they earned it for, the issue date and the status (**Active** or revoked).
- The row icons open the public certificate or revoke it.
- **All certificates** opens the organization-wide [Certificates](08-certificates.md) page. **Create Certificate** defines a new one.

## Reports

Generate downloadable CSV reports for the course.

![Course reports](images/06-course-administration/reports.jpg)

| Report                   | Contents                                              |
| ------------------------ | ----------------------------------------------------- |
| **Grade report**         | Every learner's course grade                          |
| **Problem grade report** | Scores on every graded problem                        |
| **Enrolled learners**    | Profile information for everyone enrolled             |
| **Anonymised IDs**       | Map of learners to their anonymous IDs                |
| **Issued certificates**  | Certificates issued so far                            |
| **Problem responses**    | Every response to one problem (enter its location ID) |

Reports are built in the background. Finished files are listed under **Downloads**, newest first; use the refresh icon to check for new ones. **Pending tasks** shows jobs that are still running.

## Analytics

Course-level analytics:

- **Active Enrollments** and **Completed Enrollments**
- **Enrolled Users**: a searchable table with each learner's name, email, enrollment date and last active date, plus a link to their progress

![Course analytics](images/06-course-administration/analytics.jpg)

For organization-wide numbers, see [Analytics](09-analytics.md).

## Settings

![Course settings](images/06-course-administration/settings.jpg)

- **Credentials**: the credentials attached to the course, with name, entity ID, issuer and type (for example _COURSE_CERTIFICATE_). Select **Add Credential** to attach another, or use the edit and delete icons.
- **Advanced Settings › Course Configuration**: the full list of advanced course settings (for example _Advanced Module List_), with a search box.

## Authoring

**Authoring** opens the course outline in edX Studio in a new browser tab, for editing units and components. For course details, schedule, outline and agent settings, use the LMS [Studio](07-studio.md).

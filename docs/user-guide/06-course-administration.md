# Course administration

**Course player › Administration** · `/platform/<tenant>/course-content/<course-id>/instructor?section=<section>`

`<section>` is one of `overview`, `membership`, `cohorts`, `extensions`, `attempts`, `certificates` or `reports`. Grades, Analytics, Settings and Monetization have their own addresses: `…/gradebook`, `…/analytics`, `…/configuration` and `…/monetization`.

The **Administration** tab appears in the course player for course staff and organization admins. It brings together everything you need to run a course without leaving the LMS. The same tools are also available from [Studio](07-studio.md), in a course's left-hand menu.

The left-hand menu has three groups:

- **Learners**: Grades, Membership, Cohorts, Extensions, Attempts, Certificates
- **Insights**: Reports, Analytics
- **Course**: Settings, [Monetization](#monetization) (when your organization can sell courses and you have permission to sell), Authoring (opens the course in edX Studio in a new tab)

On a phone, the menu becomes a row of buttons above the content.

## Who sees what

| Person                                                      | What they see                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Organization admins, and course team **Admin** or **Staff** | Every tool                                                                      |
| Limited staff                                               | Every tool except **Authoring**: they run the course but can't edit its content |
| Anyone with permission to view the organization's analytics | **Analytics**                                                                   |
| Learners, and admins in User mode                           | Nothing: the tab is hidden                                                      |

**Monetization** also needs permission to sell.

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
- **Filters**: narrow the list by assignment type, assignment and its grade, overall grade, track or cohort. You can also include course team members. Select **Apply filters**; each active filter then shows as a chip you can remove.
- **Percent / Absolute**: show scores as percentages or raw points.
- The badges at the top show the grading policy, for example _Homework · 50%_ and _Final Exam · 50%_.
- A dash means there is no score yet. The table shows 25 learners at a time.

To download every learner's grades, generate a **Grade report** under [Reports](#reports).

### Changing a score

1. Select the score in the table.
2. Enter the **New score** and, if you like, a **Reason**. The dialog shows the current score, the original one and the history of earlier changes.
3. Select **Save override**.

When the course's grades are frozen, a _Grades are frozen_ label appears and scores can't be changed.

### Assessments and All Grades

If the course has units that an AI agent grades (see [Creating an assessment](15-assessments.md)), the page opens on **Assessments**. Switch to **All Grades** for the table described above.

![Assessments, with the latest score of each person](images/16-assessment-results/table.jpg)

**Assessments** lists everyone who has taken one, with their latest score for each assessment, when they were last graded and their course grade.

- Search by name or email, or pick a single assessment.
- Select a person to see the agent's feedback and the points for each rubric criterion. You can also override the score there.
- _Adjusted_ marks a score that someone changed. _Not in course grade_ marks one that didn't reach the course.

For the full walkthrough, including how to change a score and why a course grade can stay at 0%, see [Reviewing assessment results](16-assessment-results.md).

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

Each person then gets a result line, for example _enrolled_, _already enrolled_ or _no account yet — will be enrolled on sign-up_.

### Course team

Choose a role, enter an email or username, and select **Add**. The table lists everyone who has that role. Select **Remove** to take someone off.

| Role                 | What they can do                                    |
| -------------------- | --------------------------------------------------- |
| **Staff**            | View and manage the course, but not change the team |
| **Admin**            | Everything, including changing the team             |
| **Beta testers**     | See content before its release date                 |
| **Data researchers** | Download course data                                |

### Discussion roles

Choose who moderates and administers the course discussions: **Administrator**, **Moderator**, **Group Moderator** or **Community TA**. Add people by email or username.

## Cohorts

Cohorts split learners into groups for discussions and cohort-specific content. Turn on the **Disabled / Enabled** switch to create cohorts and assign learners to them.

![Cohorts](images/06-course-administration/cohorts.jpg)

1. Under **New cohort**, enter a **Cohort name**.
2. Choose how learners join:
   - **Manual**: you add them yourself.
   - **Automatic (random)**: learners are spread across the automatic cohorts as they arrive.
3. Select **Create**.

Select **Manage** on a cohort to rename it, change how learners join, or add and remove learners. Add several at once by separating usernames or emails with commas or new lines. The result tells you who was added, who moved from another cohort and which entries weren't recognized.

You can then filter [Grades](#grades) by cohort.

## Extensions

Give one learner more time on a subsection, or take an extension back.

![Due date extensions](images/06-course-administration/extensions.jpg)

1. Enter the **Learner** (email or username).
2. Choose the **Subsection**.
3. Pick the **New due date**.
4. Select **Extend due date**. **Reset to course due date** removes an extension instead.

The learner sees the new date on their [Dates tab](05-course-content.md#dates-tab).

Under **Current extensions**, look up existing extensions with **Show learner's extensions** or **Show subsection extensions**.

## Attempts

![Problem attempts](images/06-course-administration/attempts.jpg)

- **Learner**: enter an email or username and select **Find progress page**. That learner's progress page opens in a new tab.
- **Problem attempts**: act on one learner's attempts at a single problem. Paste the problem's location ID from Studio (`block-v1:…type@problem+block@…`), then choose:
  - **Reset attempts**: gives the learner their attempts back and keeps their answers
  - **Delete learner state**: wipes their answers, so the problem starts fresh
  - **Rescore**: grades their existing answers again
  - **Override score**: sets the score you enter in **Score override**
- **Course-wide actions**: **Reset attempts for all learners** and **Rescore for all learners**. You are asked to confirm. They run in the background and appear under Reports › Pending tasks.

If a problem was set up wrongly, correct it in Studio, then use **Rescore for all learners**.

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
- **Enrolled Users**: a searchable table with each learner's name, email, enrollment date and last active date. The **Progress** icon opens their status, time spent, grades and completion.

![Course analytics](images/06-course-administration/analytics.jpg)

For organization-wide numbers, see [Analytics](09-analytics.md).

## Settings

![Course settings](images/06-course-administration/settings.jpg)

- **Credentials**: the credentials attached to the course, with name, entity ID, issuer and type (for example _COURSE_CERTIFICATE_). Select **Add Credential** to attach another, or use the edit and delete icons. Deleting takes effect immediately, without asking you to confirm.
- **Advanced Settings › Course Configuration**: the full list of advanced course settings (for example _Advanced Module List_), with a search box. Select **?** for help on a setting. **Save Changes** appears once you change something.

When you add a credential, fill in its **Credential Name**, **Issuer** and **Credential Type**. Then choose its **Issuing Signal**: **Course completed** or **Course passed**, the event that awards it. A description and an icon are optional.

To issue a certificate by hand, see who holds it or revoke it, use [Certificates](#certificates) instead.

## Monetization

Sell access to the course. Set a price, and people who haven't bought the course see the price and a **Purchase Now** button instead of the course content.

![Monetization section of a course that is on sale](images/06-course-administration/monetization-on-sale.jpg)

**Monetization** appears under **Course** when your organization can sell courses and you have permission to sell. The same page is in [Studio](07-studio.md), in the course's left-hand menu. For what a learner sees, see [Buying a course](04-course-pages.md#buying-a-course).

### 1. Connect Stripe

Payments go to your organization's own [Stripe](https://stripe.com) account. You connect it once, and it covers every course, program and agent the organization sells. If Stripe is already connected, skip to [step 2](#2-decide-what-happens-to-people-already-enrolled).

![Monetization before Stripe is connected](images/06-course-administration/monetization-connect-stripe.jpg)

1. Open the course, then select **Administration › Monetization**.
2. Select **Configure Stripe**. Stripe's setup opens in place of the LMS.
3. Fill in Stripe's form. Have these ready:
   - a phone number that can receive a text message
   - your business type, legal name, address and tax ID
   - the details of the person who represents the business
   - the bank account that should receive the payouts
4. On **Review and submit**, check each section. A section marked _Incomplete_ still needs something: select **Edit** to finish it.
5. Select **Agree and submit**.

![Stripe's Review and submit page](images/06-course-administration/monetization-stripe-review.jpg)

Stripe brings you back to the same course, where you see _Stripe is connected. Set a price to start selling._

![The course after returning from Stripe, ready for a price](images/06-course-administration/monetization-stripe-connected.jpg)

If you leave Stripe before finishing, the card shows **Incomplete**. Select **Complete Setup** to continue where you stopped.

Only the organization's owner can connect Stripe. Until it is ready, everyone else sees _Stripe isn't connected for this organization yet. Ask your organization's owner to connect it._

The screenshots use a Stripe test account, which is why Stripe shows _You're using a test account with test data_.

### 2. Decide what happens to people already enrolled

Do this **before** you add the first price, because adding it starts selling straight away.

Open **Advanced Settings** and choose an option under **Existing Users**:

- **Require Subscription** (the default): everyone has to buy a plan, including people who are already enrolled. They lose access until they pay.
- **Free Forever**: people who are already enrolled keep free access. Only new people pay.

Select **Save**.

![Advanced Settings with Existing Users set to Free Forever](images/06-course-administration/monetization-advanced-settings.jpg)

If selling has already started, choose **Free Forever**, select **Save**, then turn **Sell Access** off and on again. People who were enrolled before the course first went on sale get their free access back.

### 3. Set a price

![The price form](images/06-course-administration/monetization-price.jpg)

1. Enter the **Price (USD)**.
2. Choose the **Billing**: **One-time**, **Monthly** or **Yearly**.
3. Check the **Name**. Buyers see it on the payment page.
4. Optionally open **More Options** to add a **Description** and a list of **Features**. Type a feature and select **+** to add it. Buyers see both before they pay.
5. Select **Add Price**.

![More Options with a description and one feature](images/06-course-administration/monetization-price-more-options.jpg)

Adding a price turns **Sell Access** on, and the course is on sale. Until there is a price, the switch is locked.

To offer a choice, for example a monthly and a yearly plan, select **Add Price** again. Use the pencil to edit a price and the bin to delete one. Deleting the last price also turns **Sell Access** off.

### 4. Share the checkout link

**Checkout Link** opens the payment page for this course. Select the copy icon, then send the link to your customers or put it on your website. It works for people who are not signed in and for people who don't have an account yet: they see the price first, then sign in or sign up when they select **Pay**.

People who are already in your organization can also buy from the course page, with **Purchase Now**.

### Stop selling

Turn **Sell Access** off. People no longer have to pay to use the course. Your prices and the checkout link are kept, so you can turn it on again later. Adding a new price while it is off also turns it back on.

This doesn't cancel plans people already have. Anyone on a monthly or yearly plan keeps being charged until the plan is cancelled.

### Advanced Settings

| Setting                 | What it does                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Allow Free Tier**     | Lets people use basic features without paying. It must be on for a trial period to apply.                                                               |
| **Trial Period (Days)** | Free days before the first charge, on **Monthly** and **Yearly** prices. Only for people who have never had a plan for this course. `0` means no trial. |
| **Existing Users**      | What happens to people who were enrolled before the course went on sale. See [step 2](#2-decide-what-happens-to-people-already-enrolled).               |

Select **Save** after changing any of these. The **Sell Access** switch saves by itself.

### See your sales

- [Analytics › Monetization](09-analytics.md#monetization) shows revenue, sales and everyone who has access.
- [Organization settings › Monetization](12-organization-admin.md#monetization) shows the totals, every item on sale and a link to your Stripe dashboard.

## Authoring

**Authoring** opens the course outline in edX Studio in a new browser tab, for editing units and components. For course details, schedule, outline and agent settings, use the LMS [Studio](07-studio.md).

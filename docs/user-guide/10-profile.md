# Profile

**Avatar menu › Profile**, or **Sidebar › Gradebook / Credentials / Skills**

Your profile opens as a panel over the current page. The header shows your avatar (select the camera icon to change it), your name, your role badge and your email. The left-hand menu has four groups:

- **Profile**: Basic, Overview, Social
- **Records**: Gradebook, Education, Experience, Purchases (when your organization sells access)
- **AI & Data**: Memory, History, Usage
- **Account**: Privacy, Security

Select **×** to close the panel. In the desktop app, **Account** also has an **Advanced** tab with the app's own settings.

Your [learner profile](#learner-profile) is a separate page. It shows your activity, your skills and pathways, and how other people see you.

## Basic

Your account information and preferences.

![Profile: Basic](images/10-profile/basic.jpg)

- **Full Name**, **Email** and **Title**.
- **Language**: your preferred interface language.
- **About**: a short bio.
- **Features › Display Agent Sidebar**: shows or hides the AI chat-assistant launcher on the right edge of the screen.

Select **Save Changes** to keep your edits, or **Cancel** to discard them.

## Overview

Your courses, conversations, AI usage and memory, all in one place. Select the refresh icon to reload the numbers.

![Profile: Overview](images/10-profile/overview.jpg)

- **Learning**: Enrolled courses, Completed courses, Average progress, Time spent.
- **AI**:
  - **Conversations** with AI agents
  - **AI spend** and **AI requests** over the last 30 days
  - **Memories**, with whether auto-capture is on
- **Records**: how many credentials, programs and pathways you have, for example _1 credential_. The credentials link opens [Credentials](#credentials).
- **Learning progress**: a completed / in progress / not started breakdown, plus a progress bar for each enrolled course. **View gradebook** opens [Gradebook](#gradebook).

## Social

Links to your Facebook, LinkedIn and X profiles. Select **Save Changes** to keep them.

![Profile: Social](images/10-profile/social.jpg)

## Gradebook

**Sidebar › Gradebook**

Every course you are enrolled in. Use the dropdown to switch between courses, programs, pathways, credentials and skills, and the search box to filter. Each row shows the enrollment date, the course ID and a status badge (for example **Active**).

![Profile: Gradebook](images/10-profile/gradebook.jpg)

Select a course to see its details:

- completion percentage
- **Status** (passed or not), **Passed on**, **Time spent** and **Enrollment date**
- **Completion breakdown**: progress through each section, plus your last visited unit

![Gradebook course detail](images/10-profile/gradebook-course-detail.jpg)

## Education

Three tabs: **Education**, **Credentials** and **Skills**.

### Education

Add your degrees, schools and major achievements with **Add education**.

![Profile: Education](images/10-profile/education.jpg)

### Credentials

**Sidebar › Credentials**

Every certificate you have earned. Each card shows a preview, the certificate name, the course and the issue date. Select the certificate's name to open its [public page](08-certificates.md#the-public-certificate-page), where you can also print it.

![Profile: Credentials](images/10-profile/credentials.jpg)

The share icon posts the certificate's link to LinkedIn, Facebook or X, adds the certificate to your LinkedIn profile, or copies the link.

![The share menu on a certificate](images/10-profile/credential-share-menu.jpg)

### Skills

**Sidebar › Skills**

Your skills, each labelled with its status (for example **Desired**). Search to filter. To add or rate skills, use the [Skills tab](#adding-and-rating-skills) of your learner profile.

![Profile: Skills](images/10-profile/skills.jpg)

## Experience

Keep your professional history up to date.

- **Experience**: add roles, responsibilities and achievements with **Add experience**.
- **Resume**: upload your resume.

![Profile: Experience](images/10-profile/experience.jpg)

## Purchases

What you have bought: courses, programs, pathways and AI agents. The tab appears when your organization sells access.

![Profile: Purchases](images/10-profile/purchases.jpg)

- Each card shows the item, its type, the plan and price, the date and the status.
- Search by name, or filter by status (**Active**, **Trialing**, **Canceled**, **Past Due**) and by type.
- **Legacy** marks something you could already use before it went on sale. You keep it for free.

Select a card to see its details:

![Profile: details of a purchase](images/10-profile/purchase-detail.jpg)

- A one-time purchase shows the date you bought it. There is nothing to renew or cancel.
- A monthly or yearly plan shows when it renews. To cancel it, type _cancel_ to confirm and select **Cancel**. Then select **Open Stripe Portal** and finish there. You keep access until the end of the period you paid for.

To buy a course, see [Buying a course](04-course-pages.md#buying-a-course).

## Memory

Manage what the AI remembers about you.

![Profile: Memory](images/10-profile/memory.jpg)

- **Allow AI to learn from our conversations**: when on, the AI remembers useful information from your chats so it can help you better.
- **Use my saved information in responses**: when on, the AI uses what it knows about you to personalize its answers.
- **My Memories**: everything the AI has saved about you. Select **Add Memory** to add one by hand.

The memory system can be turned off for the whole organization (see [Advanced › Memory System](12-organization-admin.md#advanced)).

## History

Review and export your conversations with AI agents.

![Profile: History](images/10-profile/history.jpg)

- **Conversations**: search by agent and filter by date range, sentiment and topic.
- **Export**: download your conversations. Finished exports appear on the **Exports** tab.

## Usage

How much AI you have used: spend, tokens and requests across your conversations. Only your own activity is shown.

![Profile: Usage](images/10-profile/usage.jpg)

- **Date range**: Today, 7 days, 30 days, 90 days, All time.
- **Tiles**: Spend, Tokens (per request), Requests, Avg cost per request.
- **Spend over time**: daily spend in US dollars.
- **By model**: your share of spend for each model.

## Privacy

Set your default **Incognito** setting for conversations with AI agents.

![Profile: Privacy](images/10-profile/privacy.jpg)

| Option         | What happens                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Normal**     | Conversations are saved to your history and linked to your account. Agents use earlier turns in the same conversation for context.               |
| **Anonymized** | Conversations are saved for AI context but stripped of identifying account information. Agents still use earlier turns in the same conversation. |
| **Incognito**  | Nothing is recorded. Every message is a single question and answer; agents can't refer to earlier messages, even in the same conversation.       |

You can switch any single chat into Incognito from the chat header. An agent or your organization can override this setting for specific conversations. If the organization turns off **Allow users to control chat privacy**, every chat is logged.

## Security

- **Send Password Reset Link** emails you a link to set a new password.
- **Delete account** permanently deletes your account. This cannot be undone.

![Profile: Security](images/10-profile/security.jpg)

## Learner profile

`/platform/<tenant>/profile`

Your learner profile is a full page with seven tabs: **Activity**, **Skills**, **Credentials**, **Pathways**, **Programs**, **Courses** and **Public Profile**. Open it from the address above.

### Activity

![Learner profile: Activity](images/10-profile/learner-activity.jpg)

- **Activity Overview**: how many skills, credentials, courses, programs and pathways you have, and the hours you have spent learning. Anything at zero is hidden.
- **Time Spent**: your learning time on each of the last seven days.
- **Profile Information**: when you last visited, when you joined, your total time, and **Top Content**, the course you have spent most time on.
- **Skill Leaderboard**: your skill points, level and percentile. It appears when both your organization and your own settings allow it.

### Adding and rating skills

![Learner profile: Skills](images/10-profile/learner-skills.jpg)

| Group             | What it holds                                                                 |
| ----------------- | ----------------------------------------------------------------------------- |
| **Earned**        | Skills from courses you have completed, with their points. You can't edit it. |
| **Self-Reported** | Skills you already have, with your own rating                                 |
| **Desired**       | Skills you want to develop                                                    |

1. Under **Self-Reported** or **Desired**, select **Add Skill**, search for the skill and add it.
2. To rate a self-reported skill, select it, move the slider from 1 (Beginner) to 5 (Expert), and select **Confirm**. **Delete skill** removes it.

The LMS uses your skills to recommend content.

### Pathways

Three lists: **My pathways** (the ones you created), **Assigned pathways** (given to you by your organization) and **Enrolled pathways**. Each card shows your progress.

To create your own pathway:

1. On **My pathways**, select **Create Pathway**.
2. Enter a **Pathway Name**. A cover image, subject and description are optional.
3. Under **Add Content**, search for courses and resources and select **+** next to each one. Add at least one.
4. Select **Create Pathway**. Only you can see it.

![Create New Pathway dialog](images/10-profile/create-pathway.jpg)

### Programs, Courses and Credentials

- **Programs** and **Courses** each have two lists: the ones you are in, and the ones your organization assigned to you. The assigned lists are hidden if your organization doesn't use assignments.
- **Credentials** lists what you have earned. Select one for its details and **Download Certificate**, which prints it or saves it as a PDF. To share a certificate, use [Credentials](#credentials) in the profile panel instead.

### Public Profile

Your profile as other people see it: your banner, photo, name and social links, then your bio, education, experience, skills, credentials, resume and media.

![Learner profile: Public Profile](images/10-profile/public-profile.jpg)

- Select a pencil to edit that part.
- Under **Media**, add files of up to 25 MB, or links to a website, document or video. Tick **This is a resume** when you upload a PDF resume.
- The **Resume** tab is hidden if your organization doesn't use resumes.

Whether you can choose who sees your profile depends on your organization's **Public Profile** setting (see [Advanced](12-organization-admin.md#advanced)).

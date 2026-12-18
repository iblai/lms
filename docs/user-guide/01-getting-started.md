# Getting started

This page covers signing in, setting up your profile the first time, finding your way around the screen, and the controls in the header that are available on every page.

## Signing in

Open your organization's LMS address, for example `https://lms.ibl.ai/platform/demo-org-1/home`. If you are not signed in, you are sent to the ibl.ai sign-in page.

![ibl.ai sign-in page](images/01-sign-in/login.jpg)

You can sign in in any of these ways:

- **Email**: enter your email, select **Continue**, and follow the prompts to finish signing in.
- **Continue with Apple**, **Continue with Google** or **Continue with Microsoft**: single sign-on with an existing account.
- **Continue with Password**: email and password.

Don't have an account yet? Select **Sign Up**. Whether self-registration is allowed is controlled by your organization's **Public Registration** setting (see [Advanced settings](12-organization-admin.md#advanced)).

After signing in you land on your organization's [Home](02-home.md) page. The first time, your organization may take you through the [Start screen](#start-screen) or [onboarding](#onboarding) instead.

If your organization allows public browsing, you can look at the catalog and course pages without signing in. The header then shows **Log in** and **Sign up for free** in place of your avatar.

## Start screen

`/platform/<tenant>/start`

The Start screen is an optional set-up flow that builds your learning profile before you reach Home. The LMS uses the profile to recommend content. You see it when you open the LMS before reporting any skills, if your organization has turned it on. It fills the whole window, without the sidebar and header.

Move through the slides with **Previous** and **Next**. The dots show where you are.

1. **Welcome**: a short introduction.
2. **Select Your Role**: search for the job role that describes you best.
3. **Add Skills to Your Profile**: search for skills and add them, then rate each one from 1 to 5 (Beginner, Novice, Intermediate, Advanced, Expert). Every skill you add needs a rating before you can continue.
4. **Profile picture, social networks and resume**: all optional. The resume must be a PDF of up to 25 MB.
5. **Start Boosting Your Skills!**: select **Get Started** to save your profile and go to Home.

Organizations can turn off any slide except the first, so you may see fewer. You can change your skills later (see [Skills](10-profile.md#skills)).

## Onboarding

`/platform/<tenant>/onboarding`

Onboarding is a guided set of questions your organization can prepare for new members. Open it from the link your organization shares.

- Answer each question and select **Continue**. **Back** returns to an earlier one, and **Submit** sends the last one.
- The final step, **Meet your assistant**, opens a chat with an AI agent. Ask it your first question, then continue to Home.
- If nothing has been set up, the page reads _Nothing to set up yet_. Select **Continue** to go to Home.

Organizations can have several onboarding agents. A link to `/onboarding/<agent-id>` opens the flow of one of them.

### For admins

- When a member flow exists, you see it as a preview. Your answers are not saved.
- When none exists, you get a short workspace set-up instead: name the organization, choose its sector (Higher Education, K-12, Enterprise or Government), and invite your team.

![Workspace set-up for admins](images/01-getting-started/onboarding-setup.jpg)

Choose the onboarding agents under [Organization administration › Onboarding](12-organization-admin.md#onboarding).

## The app layout

![LMS layout with the sidebar, header and Home page](images/01-getting-started/app-layout.jpg)

The screen has four regions:

1. **Sidebar** (left): the main navigation. It starts collapsed to icons; hover over one to see its label. The icon at the top expands it, and selecting it again collapses it. The items are grouped as follows:
   - Learning: Home, Courses, Programs, Pathways, Discover
   - Admin tools (Admin mode only): Studio, Certificates, Analytics
   - Your records: Gradebook, Credentials, Skills
   - Organization (bottom): Notifications, Invites, Management, Secrets, Monetization (when your organization can sell and you have permission to), Advanced, Support
2. **Header** (top): the page title (inside a course, the course's name), global **Search**, the **User / Admin** mode toggle, the credits button, the notifications bell and your avatar menu.
3. **Main area**: the current page.
4. **Chat-assistant launcher** (right edge): opens the AI agent panel. See [AI assistant](13-ai-assistant.md).

The footer links to the **Privacy Policy** and **Terms of Use**, and shows the organization name.

On a phone, the sidebar is hidden. Select the menu button in the header to open it. The chat-assistant launcher becomes a round button at the bottom right.

### Product tour

The first time you sign in, a short tour points out the profile menu, the search box, Discover and, for admins and watchers, the organization tools at the bottom of the sidebar. Step through it with **Next** and **Back**, or leave with **Skip tour** or `Esc`.

The tour runs once per account. To see it again, add `?tour=1` to the page's address. It doesn't run on phones, inside a course, or during onboarding.

### Global search

Type in the **Search** box in the header and press **Enter**. This opens [Discover](03-discover.md) with your search applied as a `Q:` filter chip, for example `?q=linux`. The box is hidden on phones, and when your organization has turned the Discover page off.

## Admin mode and User mode

Organization admins see a **User / Admin** toggle in the header.

- **Admin** (toggle on, the default for admins) shows the full sidebar: Studio, Certificates, Analytics, Invites, Management, Secrets and Advanced.
- **User** hides the admin tools, so you see the LMS exactly as a learner does. This is useful for checking what learners experience.

![User mode: admin tools are hidden from the sidebar](images/01-getting-started/user-mode.jpg)

In User mode the sidebar shows only Home, Courses, Programs, Pathways, Discover, Gradebook, Credentials, Skills, Notifications and Support. The credits button is hidden too. Inside a course, the **Administration** tab disappears, and the **Agent** and **Course** tabs follow the rules set for learners.

Switching changes only what you see, not your role or your access:

- If you switch to User on an Analytics page, you are taken to Home. On a course's staff pages, you are taken to its Course tab.
- Reloading the page puts you back in Admin mode.
- On narrower screens, the toggle moves from the header into the profile menu.

## Credits

The card icon in the header opens a summary of your organization's AI credits.

![Credits dropdown showing remaining credits and the billing plan](images/01-getting-started/credits-menu.jpg)

- **Remaining**: credits left for AI usage, for example _100 Credits_.
- **Billing**: the current plan, for example _Free_.
- **Add Credits**: opens the billing flow to buy more credits.

Full billing settings are under [Organization administration › Billing](12-organization-admin.md#billing).

## Notifications dropdown

The bell icon shows your latest notifications, and a red badge counts the unread ones. Select a notification to open it and mark it as read, or **Mark all as read** to clear the badge. **View all** opens the [Notifications](11-notifications.md) page.

![Notifications dropdown](images/01-getting-started/notifications-dropdown.jpg)

## Profile menu

Select your avatar (top right) to open the profile menu.

![Profile menu](images/01-getting-started/profile-menu.jpg)

| Item                                    | What it does                                                                                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Profile**                             | Opens your profile: personal details, records, memory, privacy and security. See [Profile](10-profile.md).                                                |
| **Demo Org** (your organization's name) | Opens the organization settings panel. See [Organization administration](12-organization-admin.md).                                                       |
| **Organizations**                       | Lists every organization you belong to, so you can switch.                                                                                                |
| **Help**                                | Opens your organization's help center in a new tab. Admins can change its address or hide it under [Organization](12-organization-admin.md#organization). |
| **Log Out**                             | Signs you out.                                                                                                                                            |

The organization's name and **Organizations** appear only if you are an admin or belong to more than one organization.

## Switching organizations

**Organizations** in the profile menu opens a picker listing every organization your account belongs to.

![Organization picker](images/01-getting-started/organizations.jpg)

- The count at the top shows how many organizations you belong to. Use **Search organizations** to filter the list.
- Each entry shows the organization name and its key (for example `demo-org-1`). Your role there appears as a badge, such as **Admin**.
- **Default** marks the organization you land in after signing in. Select **Set default** on another entry to change it.
- Select an organization to switch to it. **Stay where I am** closes the picker without switching.

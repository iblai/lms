# Getting started

This page covers signing in, finding your way around the screen, and the controls in the header that are available on every page.

## Signing in

Open your organization's LMS address, for example `https://lms.ibl.ai/platform/demo-org-1/home`. If you are not signed in, you are sent to the ibl.ai sign-in page.

![ibl.ai sign-in page](images/01-sign-in/login.jpg)

You can sign in in any of these ways:

- **Email**: enter your email, select **Continue**, and follow the prompts to finish signing in.
- **Continue with Apple**, **Continue with Google** or **Continue with Microsoft**: single sign-on with an existing account.
- **Continue with Password**: email and password.

Don't have an account yet? Select **Sign Up**. Whether self-registration is allowed is controlled by your organization's **Public Registration** setting (see [Advanced settings](12-organization-admin.md#advanced)).

After signing in you land on your organization's [Home](02-home.md) page.

## The app layout

![LMS layout with the sidebar, header and Home page](images/01-getting-started/app-layout.jpg)

The screen has four regions:

1. **Sidebar** (left): the main navigation. The icon at the top collapses it to icons only, and selecting it again expands it. The items are grouped as follows:
   - Learning: Home, Courses, Programs, Pathways, Discover
   - Admin tools (Admin mode only): Studio, Certificates, Analytics
   - Your records: Gradebook, Credentials, Skills
   - Organization (bottom): Notifications, Invites, Management, Secrets, Advanced, Support
2. **Header** (top): the page title, global **Search**, the **User / Admin** mode toggle, the credits button, the notifications bell and your avatar menu.
3. **Main area**: the current page.
4. **Chat-assistant launcher** (right edge): opens the AI agent panel. See [AI assistant](13-ai-assistant.md).

The footer links to the **Privacy Policy** and **Terms of Use**, and shows the organization name.

### Global search

Type in the **Search** box in the header and press **Enter**. This opens [Discover](03-discover.md) with your search applied as a `Q:` filter chip, for example `?q=linux`.

## Admin mode and User mode

Organization admins see a **User / Admin** toggle in the header.

- **Admin** (toggle on, the default for admins) shows the full sidebar: Studio, Certificates, Analytics, Invites, Management, Secrets and Advanced.
- **User** hides the admin tools, so you see the LMS exactly as a learner does. This is useful for checking what learners experience.

![User mode: admin tools are hidden from the sidebar](images/01-getting-started/user-mode.jpg)

In User mode the sidebar shows only Home, Courses, Programs, Pathways, Discover, Gradebook, Credentials, Skills, Notifications and Support. The credits button is hidden too.

## Credits

The card icon in the header opens a summary of your organization's AI credits.

![Credits dropdown showing remaining credits and the billing plan](images/01-getting-started/credits-menu.jpg)

- **Remaining**: credits left for AI usage, for example _100 Credits_.
- **Billing**: the current plan, for example _Free_.
- **Add Credits**: opens the billing flow to buy more credits.

Full billing settings are under [Organization administration › Billing](12-organization-admin.md#billing).

## Notifications dropdown

The bell icon shows your latest notifications. **View all** opens the [Notifications](11-notifications.md) page.

![Notifications dropdown](images/01-getting-started/notifications-dropdown.jpg)

## Profile menu

Select your avatar (top right) to open the profile menu.

![Profile menu](images/01-getting-started/profile-menu.jpg)

| Item                                    | What it does                                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Profile**                             | Opens your profile: personal details, records, memory, privacy and security. See [Profile](10-profile.md). |
| **Demo Org** (your organization's name) | Opens the organization settings panel. See [Organization administration](12-organization-admin.md).        |
| **Organizations**                       | Lists every organization you belong to, so you can switch.                                                 |
| **Help**                                | Opens the help center in a new tab.                                                                        |
| **Log Out**                             | Signs you out.                                                                                             |

## Switching organizations

**Organizations** in the profile menu opens a picker listing every organization your account belongs to.

![Organization picker](images/01-getting-started/organizations.jpg)

- The count at the top shows how many organizations you belong to. Use **Search organizations** to filter the list.
- Each entry shows the organization name and its key (for example `demo-org-1`). Your role there appears as a badge, such as **Admin**.
- **Default** marks the organization you land in after signing in. Select **Set default** on another entry to change it.
- Select an organization to switch to it. **Stay where I am** closes the picker without switching.

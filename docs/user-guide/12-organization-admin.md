# Organization administration

**Avatar menu › _your organization's name_**, or **Sidebar › Invites / Management / Secrets / Monetization / Advanced** (Admin mode)

Organization settings open in a panel over the current page. The header shows the organization's logo, name and key (for example _Demo Org · demo-org-1_), plus your role. The left-hand menu has five groups:

- **Workspace**: Organization, Management, Invites, Onboarding, Apps
- **Integrations**: API, Secrets, Network
- **Finance**: Billing, Monetization
- **AI & data**: Memory
- **System**: Advanced

Some items only appear for some organizations and roles. **API** needs permission to manage the organization's API tokens. **Monetization** only appears when the organization can sell courses and programs, and you have permission to sell. Neither appears for _Demo Org_, so most screenshots don't show them.

Select **×** to close the panel.

The sidebar icons each open one area. **Organization**, **Onboarding**, **Apps**, **Network**, **Billing** and **Memory** open only from the profile menu. Some areas are also open to people who aren't admins but were granted a specific permission, such as **Management**.

These settings are shared with the [OS](https://os.ibl.ai), ibl.ai's agent platform. A change you make here applies there too.

## Organization

The organization's identity and support contacts. Select the pencil icon next to a field to edit it.

![Organization settings](images/12-organization-admin/organization.jpg)

| Field                      | Purpose                                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **ID**                     | The organization key used in URLs (read-only)                                                                         |
| **Name**                   | Display name, shown in the header, profile menu and footer                                                            |
| **Support**                | Support email address. Error pages show it under **Contact Support**.                                                 |
| **Call / Text**            | Support phone number                                                                                                  |
| **Help Center**            | Help-center URL. The switch shows or hides the help link across the platform, including **Help** in the profile menu. |
| **Documentation**          | Documentation URL                                                                                                     |
| **Light Logo / Dark Logo** | Logos for light and dark backgrounds. Select **×** to remove one, then upload a replacement.                          |

## Management

Users and permissions. Management uses role-based access control (RBAC), set up across seven tabs: **Users, Groups, Roles, Policies, Teams, Alerts, Applications**.

### Users

Manage every user in the organization and their predefined role. Admins have the highest level of permissions. Users can optionally be granted limited policies.

![Management: Users](images/12-organization-admin/management-users.jpg)

- **Search Users** to find someone.
- **Role**: switch a user between **Admin** and **User**.
- **Policies**: grant individual policies. _All (18) selected_ means the user has every policy.
- **Status**: turn the account on or off.
- **Invite**: add new users (see [Invites](#invites)).

### Groups

An RBAC group bundles users, so one policy assignment grants permissions to all of them. The same group can be reused across policies. Examples are _Tenant Admins_ (`tenant_admins`) and _Students_ (`students`).

![Management: Groups](images/12-organization-admin/management-groups.jpg)

Select **New Group** to create one. Use the pencil and bin icons to edit or delete a group.

### Roles

An RBAC role is a named bundle of permissions: actions applied to resources in policies. Examples are _Custom RBAC Manager_, _CRM Inviter_, _Database Readers_ and _Database Writers_.

![Management: Roles](images/12-organization-admin/management-roles.jpg)

Select **New Role** to define one.

### Policies

A policy grants a role's permissions to a set of users or groups on a set of resources. Resources are hierarchical:

- granting on `/platforms/{pk}/mentors/` covers every agent
- granting on `/platforms/{pk}/mentors/{pk}/` covers only that one agent

![Management: Policies](images/12-organization-admin/management-policies.jpg)

Each policy lists its name and the role it grants, for example _Analytics Viewer → Analytics Viewer_. Select **New Policy** to create one.

### Teams

A team is a curated set of users that you can share with others. For example, you can let another user view the team's analytics or send it notifications.

![Management: Teams](images/12-organization-admin/management-teams.jpg)

Select **New Team** to create a team and **Invite** to add people.

### Alerts

An alert pairs a team of watched users with one or more watchers. Watchers are notified when monitored events happen to a watched user, and each watcher subscribes to its own set of events.

![Management: Alerts](images/12-organization-admin/management-alerts.jpg)

Select **New Alert** to set one up. Organization-wide automatic notifications are configured separately, under [Notifications › Alerts](11-notifications.md#alerts-admins).

### Applications

Let people apply to join the organization. Review their applications here, and edit the questions they answer.

![Management: Applications](images/12-organization-admin/management-applications.jpg)

- **New form**: create an application form. Applications are turned on once a form exists. Each form shows its version, its state and actions.
- **All Submissions**: review submitted applications.
- **Blocked Users**: people who can no longer apply.

## Invites

**Sidebar › Invites**, or Organization panel › **Invites**

Invite people to the organization, or to specific courses and programs.

![Invite Users](images/12-organization-admin/invite-users.jpg)

| Tab          | How to invite                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------- |
| **Users**    | Enter an email and select **Send Invite**                                                         |
| **Courses**  | Choose users in **Select users** and courses in **Select courses**, then select **Send Invite**   |
| **Programs** | Choose users in **Select users** and programs in **Select programs**, then select **Send Invite** |

To invite many people at once, select **Upload CSV**. **Download CSV template** gives you the expected format. Each tab lists the invitations already sent and their status.

![Invite to Courses](images/12-organization-admin/invite-courses.jpg)

![Invite to Programs](images/12-organization-admin/invite-programs.jpg)

The same dialog is also available inside the organization panel:

![Invites in the organization panel](images/12-organization-admin/invites.jpg)

## Onboarding

Choose the AI agents that greet new users when they first arrive, set how each introduces itself, and copy the link that opens it. Search for an agent under **Agents**, configure it, and select **Save**. With no onboarding agent, new users skip onboarding entirely. For what new users see, see [Getting started › Onboarding](01-getting-started.md#onboarding).

![Onboarding](images/12-organization-admin/onboarding.jpg)

## Apps

Your deployed apps, with their addresses, domains and builds. Apps you deploy appear here. To point a domain you own at one of them, use **Domains** in [Advanced](#advanced).

![Apps](images/12-organization-admin/apps.jpg)

## Secrets

**Sidebar › Secrets**

Keys from other services, such as OpenAI or Stripe, that ibl.ai and your agents use. There are three tabs:

- **LLMs**: add a key from an AI company, such as OpenAI or Anthropic, so your agents can answer using its models. Select **Add LLM**. Agents never see the key itself.
- **Services**: keys for other services, for example payment providers.
- **Environment Variables**: give an agent a key it can use by name, like `ACME_API_KEY`, without ever seeing it. The real key is only sent to the addresses you allow. Turn one on for an agent on its **Sandbox** tab.

![Secrets](images/12-organization-admin/secrets.jpg)

## Network

Manage the networks available to agents' virtual machines.

Agents with **Ephemeral Virtual Machine** turned on run code on their own computer, with no internet access unless you allow it. A network is a reusable list of the addresses such a computer may reach. Pick a network for an agent on its **Sandbox** tab, under **Custom Allowlist**.

![Network](images/12-organization-admin/network.jpg)

Select **Add Network** to create one. Each network has a name, allowed hosts, a description and the date it was last updated.

## Billing

Credits and spending limits, across four tabs.

![Billing](images/12-organization-admin/billing.jpg)

- **Credits**:
  - your current plan, for example _Free_
  - the credits available, for example _100 Credits_; 1,000 credits = $1
  - **Add Credits**. You add a payment method the first time you buy.
- **Spend Limits**: caps on organization spend.
- **Agent Limits**: caps per AI agent.
- **User Limits**: caps per user.

The **Spend Cap Alert** notification can warn you when a cap is reached (see [Notifications › Alerts](11-notifications.md#alerts-admins)).

## Monetization

**Sidebar › Monetization**

Everything your organization sells, in one place.

![Monetization](images/12-organization-admin/monetization.jpg)

- **Stripe**: the account that receives the payments. Only the organization's owner sees this card. **Configured** means it is ready to take payments. Select **Stripe Dashboard** to see payments and payouts in Stripe. Before it is connected, the button is **Configure Stripe** (see [Connect Stripe](06-course-administration.md#1-connect-stripe)).
- **Sales Overview**: **Total Revenue**, **Total Sales**, **Active Paywalls** and **Total Subscribers**, for all time. Only admins see these. [Analytics › Monetization](09-analytics.md#monetization) explains each number and lists the buyers.
- **Configure item for sale**: search for a course, program or agent to sell. Select **+** to sell something that isn't in the list.
- **Configured Items**: the items you have set up, with their number of prices and whether they are **Active** or **Disabled**. Select an item to change its price and settings. They are the same as in the course's own [Monetization](06-course-administration.md#monetization) section.

## Memory

Manage users' global memories and per-agent memories.

![Organization memory](images/12-organization-admin/memory.jpg)

- **Global** tab: every user, with name, username and email. Select the eye icon to view a user's memories.
- **Agent** tab: memories kept by each agent.

## Advanced

**Sidebar › Advanced**

Organization-wide feature switches and integrations. Select **ⓘ** next to a setting for its description.

![Advanced settings](images/12-organization-admin/advanced.jpg)

| Setting                                 | What it controls                                                                                                                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Default Agent**                       | The agent that opens by default on the platform                                                                                                                                               |
| **Readable CSV Reports**                | Downloads CSV reports in a readable format: cells keep their line breaks and Markdown becomes plain text. When off, reports use the raw format.                                               |
| **Public Profile**                      | Lets users choose whether their profile is visible to others                                                                                                                                  |
| **Community Courses**                   | Lets users access courses from the community                                                                                                                                                  |
| **Discover page**                       | Lets users access the [Discover](03-discover.md) page                                                                                                                                         |
| **Agent Voice Autoplay**                | Lets the course agent's voice play automatically                                                                                                                                              |
| **Welcome Tagline**                     | The tagline in the [Home](02-home.md) greeting banner                                                                                                                                         |
| **Dashboard Courses**                   | What the Home page shows: **Catalog**, **Enrolled** or **Recommended**                                                                                                                        |
| **Agent Based Completion**              | Lets course units be completed based on the agent's recommendations. Needed for [assessments](15-assessments.md).                                                                             |
| **Agent Based Completion Popup**        | Shows a popup when the agent marks a unit complete                                                                                                                                            |
| **Onboarding**                          | How [onboarding](01-getting-started.md#onboarding) and the [Start screen](01-getting-started.md#start-screen) are displayed, and which steps appear                                           |
| **Authentication Interface**            | How the sign-in page looks                                                                                                                                                                    |
| **Advanced CSS**                        | Custom CSS for your platform                                                                                                                                                                  |
| **Recommendation System Prompts**       | The prompts the recommendation engine uses                                                                                                                                                    |
| **User Agent Creation**                 | Lets users create their own agents in the agent platform                                                                                                                                      |
| **Allow users to control chat privacy** | Lets users choose Normal, Anonymized or Incognito chat history (see [Profile › Privacy](10-profile.md#privacy)). When off, every chat is logged, whatever the user's or session's preference. |
| **Memory System**                       | The AI memory system for the organization. Turning it off stops all memory capture and use.                                                                                                   |
| **Public Registration**                 | Lets people sign up on their own, using a shareable public registration link                                                                                                                  |
| **SEO Discoverability**                 | Makes the organization's public course, program and pathway pages crawlable by search engines and AI, and lists them in the sitemap                                                           |
| **Domains**                             | **Add** a domain you own and point it at the organization's sign-in site or at one of your deployed apps                                                                                      |
| **SMTP Configuration**                  | Your own outgoing mail server: host, port (usually 587 for TLS, 465 for SSL), username and password                                                                                           |
| **Provider Configuration**              | **Add** external credential providers                                                                                                                                                         |
| **External Credential Mapping**         | **Add** mappings from your credentials to external provider templates (for example Accredible). Set up a provider first.                                                                      |

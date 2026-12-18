# Notifications

**Sidebar › Notifications**, or **bell › View all** · `/platform/<tenant>/notifications`

All users have a notification inbox. Admins also get an **Alerts** tab for the organization's automatic notifications, and a **New Notification** button for sending messages to users or groups.

## Inbox

Your notifications are listed on the left, newest first. A blue dot marks the unread ones. Select a notification to read it on the right; on a phone, it opens in a window of its own.

**Mark all as read** clears every dot and the badge on the bell.

![Notifications inbox](images/11-notifications/inbox.jpg)

## Alerts (admins)

**Alerts** lists the organization's predetermined notifications: automatic emails and in-app messages triggered by events. Toggle each one **Active** or **Inactive**. They start inactive. Select **Edit** to change the message an alert sends.

If your inbox is empty and you can send notifications, the page opens on this tab.

![Alert templates](images/11-notifications/alerts.jpg)

The available alerts are:

| Group                      | Alerts                                                                                                                                                                                                                                                          |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Learning progress          | Course Milestone Reached (completion crosses a set threshold, for example 25%, 50%, 75% or 100%), New Content Available, Course Schedule Change, Subsection Grade Update, Skill Mastery Level Change, User Progress Summary, Proactive Learning Recommendations |
| Invitations and enrollment | Course Invitation, Program Invitation, Platform Invitation, Pathway Enrollment Confirmation, Program Enrollment Confirmation, Platform Application Decision                                                                                                     |
| Licenses                   | Course License Assignment, Course License Group Assignment, Program License Assignment, Program License Group Assignment, User License Assignment, User License Group Assignment                                                                                |
| Accounts and access        | Magic Link Login, Role Change, Policy Assignment Notification, Chat Account Linked, User Notif Credentials                                                                                                                                                      |
| Support and safety         | Flagged Message Alert, Human Support Ticket Notification, Support Ticket Message                                                                                                                                                                                |
| Billing and reports        | Spend Cap Alert, Report Completed Notification                                                                                                                                                                                                                  |
| CRM                        | CRM Deal Stage Changed, CRM Person Created, CRM Person Linked To User                                                                                                                                                                                           |
| Other                      | Default Template                                                                                                                                                                                                                                                |

To have specific people notified when events happen to a set of watched users, use [Management › Alerts](12-organization-admin.md#management).

## Sending a notification (admins)

![Send New Notification dialog](images/11-notifications/new-notification.jpg)

1. Select **New Notification**.
2. Enter the **Preview** text (up to 100 characters). This is the short line users see in their inbox and the bell dropdown.
3. Write the **Content** in the rich-text editor. It supports headings, bold, italic, underline, code, alignment, lists, links, images, horizontal rules, HTML source view and full-screen editing.
4. Choose the **Send Time**: **Send immediately** or **Schedule for later**.
5. Under **Select Recipients**, choose **Users** or **Groups**, then search and select recipients. The counter shows how many users are selected.
6. Select **Send Now**, or the scheduled equivalent. **Cancel** closes the dialog without sending.

![Selecting recipients](images/11-notifications/new-notification-recipients.jpg)

# Analytics

**Sidebar › Analytics** (Admin mode) · `/platform/<tenant>/analytics`

Organization-wide analytics for learning activity, AI-agent usage, costs and audit history, plus downloadable data reports. The **Analytics** sidebar item expands into its sub-pages. The same pages are available as tabs across the top of the screen:

**Overview · Users · Courses · Programs · Topics · Transcripts · Memory · Cost · Audit · Data Reports**

## Shared filters

Most analytics pages share a filter bar:

- **All Agents**: limit the data to one AI agent, or include all of them.
- **Filter by Groups**: limit the data to one or more user groups (see [Management › Groups](12-organization-admin.md#management)).
- **Date range**: **Today**, **7D**, **30D** (the default), **90D**, or **Custom**.

The **ⓘ** icon on each card explains its metric. The calendar icon on a chart changes that chart's period.

## Overview

![Analytics overview](images/09-analytics/overview.jpg)

- **Headline tiles**: Messages, Active Users, Topics, Conversations and LLM spend.
- **Sessions**: AI sessions started over time, to spot peaks and dips.
- **Topics**: the most discussed topics, ranked by number of messages.
- **Active Users**: unique active users per day.

## Users

![Users analytics](images/09-analytics/users.jpg)

- **Tiles**:
  - users logged in right now
  - users logged in during the past 30 days
  - total registered users
- **Active Users**: unique active users per day.
- **Access Times**: a heat map of when users are most active, by day of the week and hour of the day.
- **User Details**: a per-user table, further down the page.

## Courses

![Courses analytics](images/09-analytics/courses.jpg)

- **Tiles**: Active Courses, Total Courses, Enrollments, Total Learners.
- **Course Overtime**: time learners spent in courses over the selected period.
- **Courses table**: every course with its ID and enrollment count. Search it, open a course with the ID link, or select **View details**.

![Courses table](images/09-analytics/courses-table.jpg)

### Course detail

`/platform/<tenant>/analytics/courses/<course-id>`

Drill into a single course to see:

- **Active Enrollments** and **Completed Enrollments**
- **Enrolled Users**: a searchable table with each learner's name, email, enrollment date and last active date. The **Progress** link opens that learner's progress.

Select the back arrow to return to the courses table.

![Course analytics detail](images/09-analytics/course-detail.jpg)

## Programs

The same layout as Courses, for programs.

- **Tiles**: Active Programs, Total Programs, Enrollments, Total Learners.
- **Program Overtime**: time spent in programs.
- A table of programs. Each row opens `/platform/<tenant>/analytics/programs/<program-id>`.

![Programs analytics](images/09-analytics/programs.jpg)

## Topics

What learners talk to AI agents about.

- **Tiles**: Topics, Conversations, Messages.
- **Conversations**: conversations started over time.

![Topics analytics](images/09-analytics/topics.jpg)

## Transcripts

Read the conversations between users and AI agents.

![Transcripts](images/09-analytics/transcripts.jpg)

- **Tiles**: average number of messages per conversation, average cost per conversation (with the change against last month), and average rating.
- **Filters**: search by topic, pick a user (**All users**), or **Clear All**.
- **Summary**: counts of conversations, user queries and assistant responses, plus the average sentiment score.
- **Conversation list**: each card shows the conversation title and topic tag, the user's sentiment, the user, agent and model, the number of messages, the estimated cost and the date.

Select a conversation to read its transcript on the right:

![Conversation transcript](images/09-analytics/transcript-detail.jpg)

Whether a user's conversations are recorded depends on their privacy setting and the organization's chat-privacy setting. See [Profile › Privacy](10-profile.md#privacy) and [Advanced settings](12-organization-admin.md#advanced).

## Memory

Browse what the AI memory system has captured.

- Choose the scope: **Global** or a specific agent.
- Pick a user (**You** by default).
- Search memory content, and **Pick a Date Range**.

![Memory analytics](images/09-analytics/memory.jpg)

Manage memories under [Organization administration › Memory](12-organization-admin.md#memory). Users manage their own under [Profile › Memory](10-profile.md#memory).

## Cost

The sidebar labels this page **Costs**; the tab reads **Cost**. It shows AI spend, broken into three sub-tabs.

### Spend

- **Tiles**: Weekly Costs, Monthly Costs and Total Costs, each with a sparkline.
- **Cost per Day**: daily model spend, so you can see how cost tracks usage.

![Cost: spend](images/09-analytics/cost-spend.jpg)

### Usage & latency

- **Tiles**:
  - **LLM spend**
  - **Tokens** (input / output)
  - **LLM calls**
  - **Latency p95**, with the average
- **Spend over time**: the daily cost of every traced call, stacked by the service that made it (chat, embeddings, memory, and so on).

![Cost: usage and latency](images/09-analytics/cost-usage-latency.jpg)

### Traces

Every traced AI call.

- Filter by service (**All services**) and by user (**All users**).
- The columns are Started, Service (for example _retrieval_ or _guided_prompt_generation_), User, Latency and Cost.
- Select a row to see the trace detail.

![Cost: traces](images/09-analytics/cost-traces.jpg)

## Audit

Two audit logs.

**Agent**: configuration changes made to AI agents. Filter by user, date range and action type.

![Audit: agent](images/09-analytics/audit-agent.jpg)

**Platform**: platform-wide changes and security events.

- Filter by event type, action, username, email and date range.
- Each row shows:
  - the timestamp
  - the event and action, for example _Login · Security event_ or _Create · Model change_
  - the actor
  - the resource
  - the IP address
- **View** opens the full event.

![Audit: platform](images/09-analytics/audit-platform.jpg)

## Data Reports

Downloadable CSV reports for the whole organization. Select the download icon on a card to generate that report. The agent, group and date filters at the top apply where relevant.

![Data reports](images/09-analytics/data-reports.jpg)

| Report                            | Contents                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| Agent Interaction Research Report | Session-level engagement metrics with prompt details, for research analysis                  |
| Agent List Report                 | Per-agent roster with lifecycle metadata and adoption metrics, including soft-deleted agents |
| Agent Run Telemetry Report        | Per-run LLM telemetry: latency, model, temperature and error categories                      |
| All Agent Chat History            | Detailed agent chat history for all participants                                             |
| Course Assignment Report          | Course assignments and their completion status                                               |
| Course Engagement Report          | Time spent, completion status and grades per user and course                                 |
| Course Enrollment Report          | Course enrollments with user information                                                     |
| Course Grade Report               | Subsection-level grades for enrolled users                                                   |
| Course Report                     | All courses with their basic information                                                     |
| Course Skills Report              | Skills associated with each course                                                           |
| Course Summary Report             | Enrollments, time spent and credentials per course                                           |
| Learner Metrics Report            | Courses, pathways, skills and time spent per learner                                         |
| Monthly Course Access Report      | Users who accessed courses each month, with enrollment and expiry dates from invitations     |
| My Chat History                   | Your own chat history                                                                        |
| Pathway Assignment Report         | Pathway assignments and their completion status                                              |
| Pathway Engagement Report         | Pathway completion and time spent                                                            |
| Pathway Enrollment Report         | Basic pathway enrollment information                                                         |
| Pathway Report                    | Pathways and their basic information                                                         |
| Pathway Skills Report             | Pathways and their associated skills                                                         |
| Pathway Summary Report            | Pathway enrollments and engagement                                                           |
| Program Assignment Report         | Program assignments and their completion status                                              |
| Program Enrollment Report         | Users enrolled in programs                                                                   |
| Program Report                    | Programs and their basic information                                                         |
| Program Skills Report             | Programs and their associated skills                                                         |
| Program Summary Report            | Program enrollments and engagement                                                           |
| Recommendation History Report     | Course recommendations generated for learners                                                |
| User Group Member List Report     | Users in each group, with their manager                                                      |
| User Group Metrics Report         | Courses, pathways, skills and time spent per user group                                      |
| User Metadata Report              | User profile metadata, such as company                                                       |
| User Report                       | Basic user information, including login details                                              |
| Video Engagement Report           | Video engagement data, including view timestamps                                             |

To make CSV cells easier to read in spreadsheets, turn on [Advanced › Readable CSV Reports](12-organization-admin.md#advanced). Line breaks are then kept and Markdown is converted to plain text.

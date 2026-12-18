# Analytics

**Sidebar › Analytics** (Admin mode) · `/platform/<tenant>/analytics`

Organization-wide analytics for learning activity, AI-agent usage, costs and audit history, plus downloadable data reports. The **Analytics** sidebar item expands into its sub-pages. The same pages are available as tabs across the top of the screen:

**Overview · Users · Courses · Programs · Topics · Transcripts · Memory · Cost · Audit · Monetization · Data Reports**

**Monetization** only appears when your organization sells access and you have permission to sell.

Admins and people with analytics permission see the other pages. **Watchers**, who follow particular groups of learners, see only Courses, Programs, Transcripts, Memory and Data Reports.

## Shared filters

Most analytics pages share a filter bar:

- **All Agents**: limit the data to one AI agent, or include all of them. The list is searchable.
- **Filter by Groups**: limit the data to one or more user groups (see [Management › Groups](12-organization-admin.md#management)).
- **Date range**: **Today**, **7D**, **30D** (the default), **90D**, or **Custom**.

The **ⓘ** icon on each card explains its metric. The calendar icon on a chart changes that chart's period. Headline tiles show the change against the previous period (for example _-92.5% vs last month_) and a sparkline.

Wherever a user's name or email appears as a link (in Transcripts or the Audit logs, for example), select it to open that user's profile in a dialog. Its tabs include, for example, Basic, Overview, Social, Gradebook, Education and Experience. Others depend on settings: **Privacy** appears when the organization lets users control chat privacy, **Memory** when memory is on, and **History** and **Usage** depending on your permissions.

## Overview

![Analytics overview](images/09-analytics/overview.jpg)

- **Headline tiles**: Messages, Active Users, Topics, Conversations and LLM spend.
- **Sessions**: AI sessions started over time, to spot peaks and dips.
- **Topics**: the topics users discuss, with the number of messages for each.
- **Active Users**: unique active users per day.

## Users

![Users analytics](images/09-analytics/users.jpg)

- **Tiles**:
  - users logged in right now
  - users logged in during the past 30 days
  - total registered users
- **Active Users**: unique active users per day.
- **Access Times**: a heat map of when users are most active, by day of the week and hour of the day.
- **User Details**: a per-user table further down the page, with each user's email, username, number of messages and when they were last active. Search by email or username; the table is paged.

![Users analytics: user details](images/09-analytics/users-details.jpg)

## Courses

![Courses analytics](images/09-analytics/courses.jpg)

- **Tiles**: Active Courses, Total Courses, Enrollments, Total Learners.
- **Course Overtime**: time learners spent in courses over the selected period.
- **Courses table**: every course with its name, ID and enrollment count, paged. Search by course name or ID. The course ID link opens the course in a new tab; select the row to see the course's analytics. When course IDs are long, scroll the table sideways to see the **Enrollments** column.

![Courses table](images/09-analytics/courses-table.jpg)

### Course detail

`/platform/<tenant>/analytics/courses/<course-id>`

Drill into a single course to see:

- **Active Enrollments** and **Completed Enrollments**
- **Enrolled Users**: a searchable table with each learner's name, email, enrollment date and last active date. The **Progress** icon opens that learner's status, time spent, grades and completion.

Select the back arrow to return to the courses table.

![Course analytics detail](images/09-analytics/course-detail.jpg)

## Programs

The same layout as Courses, for programs.

- **Tiles**: Active Programs, Total Programs, Enrollments, Total Learners.
- **Program Overtime**: time spent in programs.
- A table of programs with their name, ID and enrollment count. Each row opens `/platform/<tenant>/analytics/programs/<program-id>`, with the program's total, active and completed enrollments and each learner's progress.

![Programs analytics](images/09-analytics/programs.jpg)

## Topics

What learners talk to AI agents about.

- **Tiles**: Topics, Conversations, Messages.
- **Conversations**: conversations started over time.
- **Average Rating**: how users rated the agents' answers, out of 5.
- **Topics Details**: further down, every topic with its message count.

The platform groups conversations into topics automatically. To read the conversations behind a topic, filter [Transcripts](#transcripts) by it.

![Topics analytics](images/09-analytics/topics.jpg)

![Topics details](images/09-analytics/topics-details.jpg)

## Transcripts

Read the conversations between users and AI agents.

![Transcripts](images/09-analytics/transcripts.jpg)

- **Tiles**: average number of messages per conversation, average cost per conversation (with the change against last month), and average rating.
- **Filters**: search by topic, pick a user (**All users**), or **Clear All**.
- **Summary**: counts of conversations, user queries and assistant responses, plus the average sentiment score.
- **Conversation list**: each card shows:
  - the conversation title and topic tag
  - **Documents · N** when the agent retrieved documents to answer, and **Tools · N** when it used tools
  - the user's sentiment
  - the user (their full name, or their username if they have no name), email, agent and model
  - the number of messages, the estimated cost and the date

Select a conversation to read its transcript on the right. The header repeats the user, email, agent and model:

![Conversation transcript](images/09-analytics/transcript-detail.jpg)

Under an agent reply that carries extra context, a row shows **Show Details**, plus **Retrieved Documents** when the agent retrieved documents and a **Tools · N** chip when it used tools.

**Show Details** expands a panel with:

- **Used N tools**, when the agent called tools: expand it to see each tool call and what it returned
- the model
- the request context: flow, tenant and username
- the prompt and the session
- the token type; the token itself is shown as _Redacted_
- whether it was a preview, whether it was a proactive prompt, whether the caller was verified, and whether canvas was used

![Transcript: message details](images/09-analytics/transcript-message-details.jpg)

**Retrieved Documents** lists each document with its title and relevance score, an **Open Page** link to the source, and the excerpt the agent used.

![Transcript: retrieved documents](images/09-analytics/transcript-documents.jpg)

Whether a user's conversations are recorded depends on their privacy setting and the organization's chat-privacy setting. See [Profile › Privacy](10-profile.md#privacy) and [Advanced settings](12-organization-admin.md#advanced).

## Memory

Browse what the AI memory system has captured.

- Choose the scope: **Global**, or the agent dimension. With no agent picked in the filter bar it reads **All Agents**; with one picked, it shows that agent's name.
- Pick a user (**You** by default). The user list is searchable.
- Search memory content, filter by category, and **Pick a Date Range**.

**Memories by Category** shows how many memories fall into each category. The table below lists each memory with its user, agent, category and date. Select a row to see the detail, including whether the memory was captured automatically or added by hand.

When nothing matches, the page reads _No memories have been captured yet_.

![Memory analytics](images/09-analytics/memory.jpg)

Manage memories under [Organization administration › Memory](12-organization-admin.md#memory). Users manage their own under [Profile › Memory](10-profile.md#memory).

## Cost

The sidebar labels this page **Costs**; the tab reads **Cost**. It shows AI spend, broken into three sub-tabs. You need permission to view AI usage.

### Spend

- **Tiles**: Weekly Costs, Monthly Costs and Total Costs, each with a sparkline.
- **Cost per Day**: daily model spend, so you can see how cost tracks usage.

![Cost: spend](images/09-analytics/cost-spend.jpg)

Further down:

- **Cost by Provider**: a ring chart of how spend splits across model providers, for example OpenAI, Anthropic and Other.
- **Cost by LLM**: spend per model, ranked from most to least expensive.

![Cost: by provider and by model](images/09-analytics/cost-breakdown.jpg)

- **Cost per User**: spend attributed to each user, paged. **Traces →** opens the [Traces](#traces) sub-tab filtered to that user.

![Cost: per user](images/09-analytics/cost-per-user.jpg)

### Usage & latency

- **Tiles**:
  - **LLM spend**
  - **Tokens** (input / output)
  - **LLM calls**
  - **Latency p95**, with the average
- **Spend over time**: the daily cost of every traced call, stacked by the service that made it (chat, embeddings, memory, and so on). The legend below the chart names each service.

![Cost: usage and latency](images/09-analytics/cost-usage-latency.jpg)

Further down:

- **Spend by model**: cost and number of calls for each model, ranked.
- **Latency by model**: the median (p50) and 95th-percentile (p95) response time of each model.

![Cost: spend and latency by model](images/09-analytics/cost-by-model.jpg)

Per-agent figures only count calls traced since agent tagging was introduced. Earlier calls have no agent tag, so filtering by agent leaves them out.

### Traces

Every traced AI call, newest first, with the total number of traces. The list is paged.

- Filter by service (**All services**) and by user (**All users**). **Clear** appears when either filter is set and resets both.
- The columns are Started, Service (for example _retrieval_, _chat_ or _memory_extraction_), User, Latency and Cost. Calls with no user attached show **Anonymous**.

![Cost: traces](images/09-analytics/cost-traces.jpg)

Select a row to open the trace detail beside the list. Select **×** to close it. The detail shows:

- the service and the trace ID
- latency, cost and the number of observations
- the user, session, environment and start time
- **Observations**: every step of the call (middleware, model calls, tools) on a timeline, with the time, tokens and cost of each
- **Open transcript**: the conversation the call belongs to

![Cost: trace detail](images/09-analytics/cost-trace-detail.jpg)

## Audit

Two audit logs.

### Agent

Configuration changes made to AI agents.

- Filter by user (**Search for User**), by date range, and by action: **Create**, **Update** or **Delete**.
- Each row shows:
  - the user who made the change, or **Anonymous** when no user is attached to it (document training, for example)
  - what changed and on which object, for example _Updated system prompt on mentor "…"_
  - how long ago it happened

![Audit: agent](images/09-analytics/audit-agent.jpg)

### Platform

Platform-wide changes and security events. You see this log if you are an organization admin or have permission to view audit logs.

- Filters:
  - **Event type**: Login, Logout, Failed login, Password change, Export, File download, API call, Student record viewed, Grade change or Admin action
  - **Action**: Create, Update, Delete or Access
  - username, email and date range
- Under the table, _Showing X of Y entries_ gives the match count. Above 1,000 matches, a banner also suggests narrowing the date range instead of paging through them all.
- Each row shows:
  - the timestamp, in your time zone (the column header shows the offset, for example _GMT+1_)
  - the event and action, for example _Login · Security event_ or _Create · Model change_
  - the actor
  - the resource
  - the IP address

![Audit: platform](images/09-analytics/audit-platform.jpg)

**View** opens the full entry in a read-only side panel:

- the timestamp, action, actor, resource, IP address and entry ID
- for create, update and delete entries, **Changes**: each field that changed, with its value before and after
- for security events (Login, Export and so on), **Metadata**: the details recorded with the event

![Audit: entry detail](images/09-analytics/audit-entry.jpg)

## Monetization

Sales across your organization: what you earned, who bought and what is on sale.

![Monetization analytics](images/09-analytics/monetization.jpg)

- **Total Revenue**: the money your organization receives from completed sales, after the platform fee. It is lower than the prices buyers paid. For example, two sales at $49.99 show as $75.00 when the fee is 25%.
- **Total Sales**: the number of completed purchases.
- **Active Paywalls**: the number of courses, programs and agents that are on sale now.
- **Total Subscribers**: everyone with a plan, in any status. This includes people who keep free access because they were enrolled before the item went on sale, so it can be higher than **Total Sales**.
- **Subscribers by Status** and **Paywalls by Type**: the same numbers as charts.

Below the charts are two tables:

- **Subscribers**: the user, the item and its type, the plan, the amount, the date and the status. Filter by **Active**, **Trialing**, **Canceled** or **Past Due**. **Legacy** marks people who keep free access because of [Existing Users › Free Forever](06-course-administration.md#2-decide-what-happens-to-people-already-enrolled). They have no plan or amount.
- **Configured Paywalls**: every item you have set up to sell, its number of active prices, and whether it is **Active** or **Disabled**. Filter by **Agent**, **Course** or **Program**.

![Subscribers and Configured Paywalls](images/09-analytics/monetization-subscribers.jpg)

To put a course on sale, see [Course administration › Monetization](06-course-administration.md#monetization).

## Data Reports

Downloadable CSV reports for the whole organization. The agent, group and date filters at the top apply where relevant.

1. Select the download icon on a report's card.
2. Choose a date range, if you want one.
3. Select **Generate & download report**.

Once a report exists, its card shows when it was generated. Use **Download report** to get the same file again, or **Regenerate report** for fresh data.

A link to a report opens a page that downloads the file for you. Old links expire; generate a new report if that happens.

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

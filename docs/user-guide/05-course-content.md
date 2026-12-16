# Taking a course

**Course page › Access Course** · `/platform/<tenant>/course-content/<course-id>/agent` when the course has agent content mode on, otherwise `…/course`

The course player is where you work through a course. It shows the course outline on the left and the current unit on the right. Tabs along the top give you the AI agent, the unit itself, your progress, dates, discussions, learning outcomes and instructors.

![Course player](images/05-course-content/course-tab.jpg)

## Layout

### Outline (left)

- **Progress bar**, for example _2 of 14 units completed · 20%_.
- **Sections**, each with its own progress (for example _1 of 4 completed_). Expand a section to see its subsections and units.
- Completion markers:
  - filled check: completed
  - partial ring: in progress
  - empty circle: not started
- Graded subsections show a small assignment icon.
- Select a unit to open it. The panel icon next to the unit title hides or shows the outline.

### Unit header (right)

- **Unit title**
- **Progress**: your course completion
- **Grade**: your current weighted grade
- **Previous Unit** and **Keep Learning**: move backwards or forwards through the course

### Tabs

| Tab                | What it shows                                                          | When it appears                                                      |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Agent**          | The current unit, worked through with the course's AI agent            | When the course has agent content mode on. It is then the first tab. |
| **Course**         | The current unit's content: readings, videos, problems, quizzes        | Unless the course turns course content mode off                      |
| **Progress**       | Completion, grades and certificate status                              | Always                                                               |
| **Dates**          | Course milestones and due dates                                        | Always                                                               |
| **Discussions**    | The course discussion forum                                            | When discussions are available for the course                        |
| **Learning Info**  | The course's learning outcomes                                         | When the course lists learning outcomes                              |
| **Instructors**    | The course team                                                        | When the course lists instructors                                    |
| **Administration** | Staff tools (see [Course administration](06-course-administration.md)) | For course staff only                                                |

Tabs that don't fit on screen move into a **More** menu at the end of the row.

## Agent tab

![Agent tab](images/05-course-content/agent-tab.jpg)

When a course has agent content mode on (set in [Studio › Agent & Content Mode](07-studio.md#agent--content-mode)), the **Agent** tab comes first, and **Access Course** opens it. Instead of reading each unit on your own, you work through it in a chat with the course's AI agent, which knows which unit you are on.

- The outline, the unit header, **Previous Unit** and **Keep Learning** work as on the Course tab. When you move to another unit, the agent moves with you.
- Pick one of the suggested prompts, or type your own in **Ask anything**.
- On an assessment unit, the tab switches to assessment mode (_Switched to assessment mode_) and shows that unit's own assessment agent. Answer its questions to get your score and feedback, and to complete the unit. Course authors can see [Creating an assessment](15-assessments.md).
- The **Fullscreen** button next to the search bar gives the chat the whole window. The button in the top-right corner exits fullscreen.
- If **agent based completion** is on for the course, the agent marks units complete as you work through them, instead of the default timer.

The chat-assistant launcher on the right edge is hidden on this tab, because the agent is already on the page.

## Course tab

The Course tab shows the unit's content as the course team built it in Studio. Units are marked complete as you go through them. If **agent based completion** is on for the course, the agent on the Agent tab completes units instead.

Staff also see a **STAFF DEBUG INFO** button under each problem for troubleshooting.

## Progress tab

![Progress tab](images/05-course-content/progress.jpg)

- **Course completion**: how much of the released content you have finished, as a donut chart and a percentage.
- **Grades**: your _current grade_ against the _passing grade_, for example 70%.
- **Grade summary**: each assignment type (for example _Homework 50%_ and _Final Exam 50%_), its weight, your grade and the weighted total.
- **Detailed grades**: the score for every graded subsection, grouped by section.
- **Certificate status**: whether you qualify for the course certificate. You need a passing grade.
- **Related links** to Dates and Discussions.

## Dates tab

**Important dates** lists course milestones on a timeline, for example _Course starts_, along with assignment due dates. Today's date is marked **Today**.

![Dates tab](images/05-course-content/dates.jpg)

## Discussions tab

The forum for the course. The left-hand menu switches between **All posts**, **My posts**, **Topics** and **Learners**.

![Discussions: all posts](images/05-course-content/discussions.jpg)

- **All posts**: search posts, filter by post type (all, discussions or questions) and status, and sort by recent activity.
- **Add a post**: start a new thread.

![Add a post](images/05-course-content/discussions-add-post.jpg)

To add a post:

1. Choose the **Post type**:
   - **Discussion**: share ideas and start a conversation
   - **Question**: ask something and get an answer
2. Pick the **Topic area**, for example _General_ or a course section.
3. Enter a **Post title** and the **Post content**. Markdown is supported.
4. Optionally untick **Follow this post**, or tick **Post anonymously** if the course allows it.
5. Select **Submit**.

**Topics** lists every discussion topic. Topics are grouped by course section, with counts of discussions and questions:

![Discussion topics](images/05-course-content/discussions-topics.jpg)

**Learners** shows each learner's posts, responses, replies and reported posts. You can search it by username and sort it by activity:

![Discussion learners](images/05-course-content/discussions-learners.jpg)

## Learning Info tab

**What You'll Learn**: the course's learning outcomes.

![Learning Info tab](images/05-course-content/learning-info.jpg)

## Instructors tab

Lists the instructors and course team. Expand an entry to read their biography.

![Instructors tab](images/05-course-content/instructors.jpg)

## Earning a certificate

Once you reach the course's passing grade, any certificate attached to the course is issued to you automatically. Course staff can also issue it by hand. Your certificates appear under [Profile › Credentials](10-profile.md#credentials), and each one has a shareable public page. See [Certificates](08-certificates.md#the-public-certificate-page).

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
- Graded subsections show a small clipboard icon, and timed exams a timer icon.
- Select a unit to open it. If you are on the Agent tab you stay there; from any other tab, the unit opens on the Course tab.
- The panel icon next to the unit title hides or shows the outline. Your browser remembers the choice. On a phone, the outline opens as a drawer from the same spot.

Opening a course takes you to the unit you last visited, or to the first unit.

### Unit header (right)

- **Unit title**, after the section and subsection it belongs to
- **Progress**: your course completion
- **Grade**: your current weighted grade, if the course is graded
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

A course can limit the Agent and Course tabs to some people only. If you open a tab you can't use, you are moved to the one you can.

### Media

When the current unit contains PDFs, videos or other media, a **Media** button appears in the header. Choose an item from its list: on the Agent tab it opens in a preview, and on the Course tab the page scrolls to it.

## Agent tab

![Agent tab](images/05-course-content/agent-tab.jpg)

When a course has agent content mode on (set in [Studio › Agent & Content Mode](07-studio.md#agent--content-mode)), the **Agent** tab comes first, and **Access Course** opens it. Instead of reading each unit on your own, you work through it in a chat with the course's AI agent, which knows which unit you are on.

- The outline, the unit header, **Previous Unit** and **Keep Learning** work as on the Course tab. When you move to another unit, the agent moves with you.
- Pick one of the suggested prompts, or type your own in **Ask anything**. You can also attach files, dictate, or start a voice call.
- Under each reply you can copy it, rate it, share it, download it, report it, have it read aloud or ask for a new one.
- **New chat**, the speech bubble in the header, starts a fresh conversation.
- The play icon in the header turns on autoplay, so replies are read aloud. It appears only when both the course and the organization allow it, and it is off each time you load the page.
- On an assessment unit, the tab switches to assessment mode (_Switched to assessment mode_) and shows that unit's own assessment agent. Answer its questions to get your score and feedback, and to complete the unit. Course authors can see [Creating an assessment](15-assessments.md).
- The **Fullscreen** button next to the search bar gives the chat the whole window. The button in the top-right corner exits fullscreen.
- If **agent based completion** is on for the course, the agent marks units complete as you work through them, instead of the default timer. Your organization can also show a **Lesson complete** message each time, where you choose **Stay here**, **Previous unit** or **Keep Learning**.

On a phone, these controls are in the **⋮** menu next to the unit buttons.

The chat-assistant launcher on the right edge is hidden on this tab, because the agent is already on the page.

## Course tab

The Course tab shows the unit's content as the course team built it in Studio. Units are marked complete as you go through them. If **agent based completion** is on for the course, the agent on the Agent tab completes units instead.

Staff also see a **STAFF DEBUG INFO** button under each problem for troubleshooting.

### Bookmarks

`/platform/<tenant>/course-content/<course-id>/bookmarks`

Each unit has a bookmark button. The Bookmarks page lists the units you have bookmarked, so you can come back to them quickly. It has no tab of its own: open it from the address above.

### Timed exams

If a unit is part of a timed exam, you see the time limit before the content.

1. Select **I am ready to start this timed exam.** Start only when you have time to finish: the countdown keeps running once it begins.
2. Work through the exam. A banner shows the time left.
3. Select **End My Exam** and confirm to submit it. It is submitted automatically when the time runs out.

## Progress tab

![Progress tab](images/05-course-content/progress.jpg)

- **Course completion**: how much of the content you have finished, as a donut chart and a percentage. Some content may not be released yet.
- **Grades**: your _current grade_ against the _passing grade_, for example 70%. If the course uses letter grades, the grade ranges are listed too.
- **Grade summary**: each assignment type (for example _Homework 50%_ and _Final Exam 50%_), its weight, your grade and the weighted total.
- **Detailed grades**: the score for every graded subsection, grouped by section. Select **Show** to see the score for each problem. A lock marks a subsection you can't access.
- **Certificate status**: whether you qualify for the course certificate and what you still need. Once you have earned one, **Request certificate** or **View certificate** appears here.
- **Related links** to Dates and Discussions.

## Dates tab

**Important dates** lists course milestones on a timeline, for example _Course starts_, along with assignment due dates. Today's date is marked **Today**. Dates are shown in your time zone.

![Dates tab](images/05-course-content/dates.jpg)

| Badge                | Meaning                                                     |
| -------------------- | ----------------------------------------------------------- |
| **Completed**        | You have finished the assignment                            |
| **Past due**         | The due date has passed and the assignment isn't finished   |
| **Due next**         | The next assignment to finish                               |
| **Not yet released** | The assignment is scheduled but not open yet                |
| **Verified only**    | The assignment is open only to learners on a verified track |

If you fall behind in a self-paced course with a suggested schedule, a notice offers **Shift due dates**. It moves your past-due assignments into the future, and you keep your progress.

If the course team gives you more time on an assignment, the new due date shows here.

## Discussions tab

The forum for the course. The left-hand menu switches between **All posts**, **My posts**, **Topics** and **Learners**.

![Discussions: all posts](images/05-course-content/discussions.jpg)

- **All posts**: search posts, then narrow the list:
  - by type: all, discussions or questions
  - by status: any, unread, following, unanswered or unresponded. Course staff can also pick reported.
  - sorted by recent activity, most activity or most votes
- **My posts**: the same list, with only the posts you wrote.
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

Select a post to read it. Inside, you can vote for it or for a response, follow it, copy its link, report it, and reply. You can edit or delete what you wrote.

Moderators, administrators and community TAs can also edit, pin, close, reopen and delete any post, and endorse a response or mark it as the answer. These roles are given in [Administration › Membership](06-course-administration.md#discussion-roles).

**Topics** lists every discussion topic. Topics are grouped by course section, with counts of discussions and questions:

![Discussion topics](images/05-course-content/discussions-topics.jpg)

**Learners** shows each learner's posts, responses, replies and reported posts. You can search it by username and sort it by activity. The course team can turn this view off.

![Discussion learners](images/05-course-content/discussions-learners.jpg)

## Learning Info tab

**What You'll Learn**: the course's learning outcomes.

![Learning Info tab](images/05-course-content/learning-info.jpg)

## Instructors tab

Lists the instructors and course team. Expand an entry to read their biography.

![Instructors tab](images/05-course-content/instructors.jpg)

## Earning a certificate

A certificate attached to the course is issued to you automatically, either when you reach the passing grade or when you complete every unit, depending on how it is set up. Course staff can also issue it by hand. Your certificates appear under [Profile › Credentials](10-profile.md#credentials), and each one has a shareable public page. See [Certificates](08-certificates.md#the-public-certificate-page).

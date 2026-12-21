# Studio

**Sidebar › Studio** (Admin mode) · `/platform/<tenant>/studio`

Studio is where admins create courses and programs and edit their details, schedule, outline and AI-agent settings. Organization and department admins see it, in Admin mode. Anyone else who opens a Studio address is sent back to the LMS.

![Studio home](images/07-studio/studio-home.jpg)

## Studio home

- The **Content** filter switches between **Courses** and **Programs**. Tick both to see everything.
- The other facets work as in [Discover](03-discover.md#filters): Language, Level, Topics, Tags, Subject, Format, Price and Certificate.
- **Search courses** (or **Search courses and programs**) filters by title.
- Select a card to open it in Studio.
- **Create Course** creates a course. When both content types are shown, the button becomes **Create** with a menu.

![Create menu](images/07-studio/create-menu.jpg)

## Creating a course

1. Select **Create Course** (or **Create › Course**).
2. Enter a **Course name**, for example _Introduction to Data Science_.
3. Enter a **Description**: what learners will get out of the course.
4. Select **Create Course**.

![Create Course dialog](images/07-studio/create-course.jpg)

When the course is created, the dialog shows _Course created successfully._ Select **Continue in Studio** to open the new course on its **Details** page, or **Close** to stay on Studio home.

What you get:

- A course key such as `course-v1:demo-org-1+Foundations-of-Generative-AI+2026_efJ`: your organization, a course number made from the name, and a run. It can't be changed later.
- English as the language, and a start date set to the moment you create it. This locks the pacing straight away: to change it, see [Course Pacing](#course-pacing).
- An empty outline.

The course appears in Studio, Discover and course pickers once the catalog has indexed it, which can take a while. **Continue in Studio** works straight away.

## Creating a program

1. Tick **Programs** in the Content filter, then select **Create › Program**.
2. Enter a **Program name**, for example _Data Science Fundamentals_.
3. Check the **Program ID**, for example `data-science-fundamentals`. It is filled in from the name, and can hold letters, digits, hyphens and underscores. The ID is used in the program's URL and **cannot be changed later**.
4. Select **Create Program**.

![Create Program dialog](images/07-studio/create-program.jpg)

Add courses and fill in the program details from the program page (see [Program pages](04-course-pages.md#program-pages)).

## Editing a course

Opening a course in Studio shows a breadcrumb (_Studio › Course name_) and a **View Course** link to its learner-facing page. The left-hand menu has:

- **Details** and **Outline**
- **Learners**: Grades, Membership, Cohorts, Extensions, Attempts, Certificates
- **Insights**: Reports, Overview, Analytics
- **Course**: Settings, [Monetization](06-course-administration.md#monetization) (when your organization can sell courses and you have permission to sell)

The Learners, Insights and Course items are the same tools as the course player's Administration tab. See [Course administration](06-course-administration.md).

### Details

All the information shown on the course page. Edit the fields, then select **Save Changes**, or **Discard Changes** to undo.

![Course details: basic information and schedule](images/07-studio/course-details.jpg)

| Section                     | Fields                                                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Basic Information**       | Organization, Course Number and Course Run (read-only), plus a link to the Course Summary Page                                                                                                                                  |
| **Course Schedule**         | Course Start (required), Course End, Enrollment Start, Enrollment End. Times are in your local timezone. Each end must come after its start.                                                                                    |
| **Course Pacing**           | **Instructor-Paced**: content follows the release and due dates you set. **Self-Paced**: learners complete the material any time before the course end date. See [Course Pacing](#course-pacing).                               |
| **Course Details**          | Main Course Language                                                                                                                                                                                                            |
| **Course Metadata**         | Subject, Level, Tags, Topics, Promotion Tags. These power the [Discover](03-discover.md) filters.                                                                                                                               |
| **Introducing Your Course** | Course Title (required, 50 characters), Subtitle (150), Duration, Introduction Video (YouTube ID), Short Description (about 150, shown on cards), Description (1000), Overview, Card Image, Banner Image, Video Thumbnail Image |
| **Learning Outcomes**       | The _What you'll learn_ list, one outcome per line. **Add Outcome** adds another.                                                                                                                                               |
| **Instructor Details**      | Name, Title, Organization, Photo, Biography                                                                                                                                                                                     |
| **Requirements**            | Hours of Effort per Week, Prerequisite Course                                                                                                                                                                                   |
| **Agent & Content Mode**    | AI-agent settings (see below)                                                                                                                                                                                                   |

![Course details: introducing your course](images/07-studio/course-details-introducing.jpg)

#### Course Pacing

Pacing can't be changed once the course has started. To change it afterwards:

1. Move **Course Start** to a later date, select **Save Changes**, and reload the page.
2. Choose the pacing and save again.
3. Set the start date you want and save.

#### Images

For the card, banner and video thumbnail, select **Upload** to add a JPEG or PNG, or type the path of an image already in the course's Files & Uploads. The card image appears in the catalog, and the banner behind the title on the course page.

![Course details: images](images/07-studio/course-details-images.jpg)

#### Learning outcomes and instructors

![Course details: learning outcomes](images/07-studio/course-details-outcomes.jpg)

Learning outcomes also appear on the course's **Learning Info** tab, and instructors on its **Instructors** tab.

#### If something doesn't work

| What you see                                           | What to do                                                                                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Could not save the course details. Please try again._ | Check the schedule dates. Then check each instructor's **Organization**: it currently has to be your organization's key, for example `demo-org-1`. Your edits stay in the form. |
| An image upload fails                                  | Open **Outline** once, which signs you in to edX Studio, then come back to **Details** and upload again.                                                                        |

### Agent & Content Mode

Connect an AI agent to the course and choose how learners work through it.

![Agent & Content Mode](images/07-studio/course-details-agent-mode.jpg)

| Setting                           | Effect                                                                                                            |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Course Agent ID**               | The unique ID of the agent attached to this course                                                                |
| **Hide agent**                    | Hides the agent from learners in this course                                                                      |
| **Enable agent content mode**     | Learners work through units with the agent. Choose who gets it under **Agent Content Mode Target Users**.         |
| **Enable course content mode**    | Learners work through the course content itself, for the users chosen under **Course Content Mode Target Users**. |
| **Enable agent autoplay**         | Agent responses are read aloud automatically. Learners can turn this off for a session.                           |
| **Enable agent based completion** | Units are marked complete when the agent judges them complete, instead of after the default 5-second timer        |

### Outline

The Outline is edX Studio's own course page, embedded in the LMS. You are signed in to Studio automatically, so you can build the whole course here: sections, subsections and units, and the content inside each unit (text, video, problems).

![Course outline](images/07-studio/course-outline.jpg)

- **New Section** adds a section. **New Subsection** (inside a section) adds a subsection.
- Expand a row (▸) to see its children. Graded subsections show their assignment type, for example _Homework_.
- Select a name, or the pencil next to it, to rename it.
- The **⋮** menu on each row holds its actions: **Configure** (release date, grading and visibility), **Manage Tags**, **Duplicate** and **Delete**. Drag the handle on the right to reorder rows.
- **Section Highlights** shows the highlights set for that section.
- **Reindex** rebuilds the course search index after large changes.
- **View Live** opens the published course in a new tab.

#### Editing a unit

Select a unit to open it.

![A unit open in the Outline](images/07-studio/unit-editor.jpg)

1. Under **Add New Component**, choose what to add, for example **Text**, **Problem** or **Video**.
2. Select **Edit** on the component, write the content, and select **Save**.
3. Select **Publish**.

Studio saves each change as you make it, but learners see it only after you publish. The panel on the right shows whether the unit is live or has unpublished changes, and who can see it. **Hide from learners** keeps it for staff only. You can also publish a whole section or subsection from the outline.

#### Grading a subsection

Open the subsection's **⋮** menu, select **Configure**, and choose an assignment type, such as _Homework_ or _Final Exam_. The types, their weights and the pass mark come from the course's grading policy. Learners see their scores on the [Progress tab](05-course-content.md#progress-tab), and staff under [Grades](06-course-administration.md#grades).

#### Assessments

To add a unit where an AI agent asks questions and grades the answers, see [Creating an assessment](15-assessments.md).

#### Opening edX Studio in its own tab

**Administration › Authoring** opens the same Studio page in a new tab. If Studio can't sign you in here, the page shows _We couldn't sign you into Studio here. Please reload the page to try again._

## Deleting a course

> **Deleting a course is permanent.** Its content cannot be restored, and learners' enrollments, grades and certificates are left without a course. If learners have already used the course, archive it instead by setting a **Course End** date in the past on its [Details](#details) page.

Only admins of the organization that owns the course (and platform staff) can delete it. Other authors don't see the option.

1. On Studio home, open the course, then select **Delete Course** at the top right.
2. Check the course name and ID in the dialog, then select **Delete Course**.

You return to Studio home, and the course disappears from your lists straight away. Other people may still see it in the catalog until the catalog updates. If the course can't be deleted, the dialog says why and nothing is deleted.

# Reviewing assessment results

**Course player › Administration › Grades** · `/platform/<tenant>/course-content/<course-id>/gradebook`

When an AI agent grades an [assessment](15-assessments.md), the score, the feedback and the rubric points appear under the course's **Grades**. There you can see who has taken each assessment, read why they got their score, and correct it if needed.

You need to be an organization admin, or on the course team as **Admin**, **Staff** or limited staff. See [Who sees what](06-course-administration.md#who-sees-what).

![Assessment results for everyone who has taken one](images/16-assessment-results/table.jpg)

## Where the results come from

The learner opens an assessment unit in the course and starts a chat on the **Agent** tab.

![An assessment unit before the learner starts](images/16-assessment-results/unit-open.jpg)

The agent asks its questions one at a time.

![The learner's first answer, and the next question](images/16-assessment-results/questions.jpg)

After the last answer, the agent gives the score with its feedback, and the unit is checked in the outline. This learner, Alex, scored 40.5 out of 50, or 81%.

![The score and the feedback in the chat](images/16-assessment-results/score.jpg)

That 81% is the score you see in the table at the top of this page.

## Open the results

1. Open the course and select the **Administration** tab. If you are an organization admin and don't see it, switch the header toggle to **Admin**.
2. Select **Grades**. If the course has assessments, the page opens on **Assessments**.

The line under the title says how many people have taken an assessment, for example _4 of 7 users_. Each row is a person, with the most recently graded first.

| Column                    | What it shows                                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **User**                  | Name and email                                                                                                                |
| One column per assessment | The score of the latest attempt, even if an earlier one was higher. The section is under the name, as units can share a name. |
| **Last Graded**           | The date of the person's most recent grade                                                                                    |
| **Course Grade**          | The overall grade in the course (see [Why the course grade can be 0%](#why-the-course-grade-can-be-0))                        |

| In a score cell         | Meaning                                                   |
| ----------------------- | --------------------------------------------------------- |
| **–**                   | Not taken yet                                             |
| **Adjusted**            | Someone on the course team changed the agent's score      |
| **Not in course grade** | The score couldn't be added to the learner's course grade |

If the table is wider than the screen, collapse the course outline with the button to the left of the breadcrumb.

## Find a result

- **Search by name or email** finds a person.
- **All Assessments** narrows the table to one assessment. They are listed by section.

![The list of assessments, by section](images/16-assessment-results/filter.jpg)

With an assessment selected, the table lists only the people who have taken it.

![The table for one assessment](images/16-assessment-results/filtered.jpg)

## Read the feedback and the rubric

Select a person to open their results. The panel shows how many assessments they have taken, their course grade, and every assessment by section.

![One learner's results in every assessment](images/16-assessment-results/learner-panel.jpg)

Select an assessment to see:

- **Feedback**: the agent's overall comments
- **Rubric**: the points for each criterion, with the reason for them. The points add up to the score, here 46 out of 50, or 92%.

![The feedback and the rubric points of one assessment](images/16-assessment-results/feedback-rubric.jpg)

If someone took the assessment more than once, the number of attempts appears under its name. The panel shows the feedback for the latest attempt, and lists the earlier scores at the bottom.

![The scores of earlier attempts, next to Override Grade](images/16-assessment-results/attempts.jpg)

## Change a score

1. Open the person's results and select the assessment.
2. At the bottom, select **Override Grade**.
3. Enter the **Override Points**. These are points, not a percentage: 43 out of 50 becomes 86%.
4. If you like, explain the change under **Override Feedback**.
5. Select **Save**. The new score replaces the agent's in the course.

![The Override Grade form](images/16-assessment-results/override.jpg)

The score is then marked **Adjusted**. The panel shows the old and new scores, who made the change, when, and the explanation. The agent's feedback and rubric points stay as they were.

![An adjusted score](images/16-assessment-results/adjusted.jpg)

The change applies to that attempt only. If the learner takes the assessment again, the table shows the score of the new attempt.

### Go back to the agent's score

Select **Override Grade** again, then **Clear**. The agent's score is restored in the course.

![The form for an adjusted score, with the Clear button](images/16-assessment-results/override-clear.jpg)

## Why the course grade can be 0%

An assessment score counts towards the course grade only when its subsection is graded. In the example above, everyone's **Course Grade** is 0%, even with scores of 100%, because the course has no graded subsections.

To check, open **Administration › Overview** and look at **Graded subsections**.

![The Overview of a course with no graded subsections](images/16-assessment-results/graded-subsections.jpg)

**All Grades**, at the top right of **Grades**, shows the same thing: it has one column per graded subsection, so here only **Total** is left.

![All Grades in a course with no graded subsections](images/16-assessment-results/all-grades.jpg)

To make an assessment count, give its subsection an assignment type. See [Counting the score in the course grade](15-assessments.md#counting-the-score-in-the-course-grade). For the rest of **All Grades**, see [Grades](06-course-administration.md#grades).

## If something doesn't look right

| What you see                                      | What to check                                                                                                                                            |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| There is no **Assessments** view                  | The course has no published assessment units. Check that **Assessment Mode** is **True** on the [component](15-assessments.md#12-fill-in-the-component). |
| **No Results Yet**                                | Nobody has been graded yet. A score appears only after the agent has graded the answers, not when the learner starts.                                    |
| **Assessment Results Not Available**              | The agents that grade the course were deleted, or you don't have access to them.                                                                         |
| _1 assessment isn't shown…_                       | You don't have access to that assessment's agent. The other results are complete.                                                                        |
| **Not in course grade**                           | The score couldn't be sent to the course. On the component, check that **Scored** is **True** and **Weight** is above 0.                                 |
| A learner finished, but their score is missing    | Ask whether the agent gave them a score in the chat. If it didn't, see [If something doesn't work](15-assessments.md#if-something-doesnt-work).          |
| The agent gave a score, but it isn't in the table | Only scores from a chat inside the assessment unit appear here. A chat with the same agent anywhere else, such as in the OS, doesn't count.              |
| An assessment opens on the chat of another one    | The two units use the same agent. Ask learners to select **New Chat** at the start of each assessment, so each unit gets its own answers.                |

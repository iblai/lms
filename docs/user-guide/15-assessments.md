# Creating an assessment

**OS › Edit Agent › Grader**, then **Sidebar › Studio › Course › Outline** (Admin mode)

An assessment is a course unit where an AI agent asks the questions, grades the answers against your rubric, and then marks the unit complete. Learners only have to chat with it.

You set it up in two apps, as an organization admin:

1. In the **OS** (`https://os.ibl.ai`), you [prepare the agent](#part-1-prepare-the-agent-in-the-os): what it asks, when it grades and how it scores.
2. In the **LMS** (`https://lms.ibl.ai`), you [add the agent to a unit](#part-2-add-the-agent-to-the-course) of your course.
3. You [check that agents can complete units](#part-3-check-the-completion-settings). The organization setting is needed only once.
4. You [try it](#part-4-try-it) as a learner would.

This page builds a small example, _Linux Basics Check_: three questions on Linux commands, worth 10 points each.

![A finished assessment: the score in the chat, and the unit checked in the outline](images/15-assessments/completed.jpg)

## Part 1: Prepare the agent in the OS

### 1. Pick the agent

Open **Explore** in the OS, find the agent and select its card. You can also create a new one. Use an agent made for this assessment, because its prompt and rubric fit one assessment only.

![Explore Agents with a search for Linux](images/15-assessments/explore.jpg)

### 2. Open the Grader

Select the agent's name at the top of the chat, then **Grader**.

![The agent's menu with Grader highlighted](images/15-assessments/agent-menu.jpg)

Leave the two switches at the top for step 5. Grading can only be turned on once the setup is saved and the rubric has a criterion.

### 3. Fill in the Grading Setup

On the **Grading Setup** tab, fill in the three fields, then select **Save**.

| Field                               | What to choose                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **What Gets Graded**                | **The Conversation** grades all the answers together. **A Submission** grades one piece of work, such as an essay. |
| **Feedback Shared with the Person** | How much of the result learners see. **Overall + per Criterion** shows the most.                                   |
| **Grading Instructions**            | Who the learners are, what earns full credit, and what earns part of it.                                           |

![The Grading Setup tab, filled in](images/15-assessments/grading-setup.jpg)

### 4. Build the rubric

1. Open the **Rubric** tab and select **Add Criterion**.
2. Enter a **Name**, describe under **Criteria** what earns the points, and set the **Points**.
3. Select **Save**.

Add one criterion for each thing you want to score. If the tab still asks you to save the grading setup first, refresh the page.

![Add Criterion dialog](images/15-assessments/criterion-add.jpg)

### 5. Turn on grading and lesson completion

Turn on the grading switch at the top of the panel, then **Lesson Completion** below it. The first lets the agent score the work. The second lets it mark the lesson complete.

![Both switches on, and a rubric worth 30 points](images/15-assessments/rubric.jpg)

Both apply to new chats only. A chat that was already open keeps working as before.

### 6. Tell the agent when to grade

Open **Prompts** and select **Edit** under **System Prompt**. Say what to ask, and give a clear condition for grading. Without one, the agent may grade too early or not at all. Then select **Save**.

This is the prompt used in the example:

```
You run a short check on basic Linux commands. Ask these three questions one at a time, and wait for each answer:

1. Which commands show the current folder and move to another one?
2. How do you list all files, including hidden ones?
3. What does chmod 644 notes.txt do?

When the learner has answered all three questions, grade the conversation right away, without asking first. Then share the score and the feedback, and say the check is complete. Never grade before the third answer, and never give the answers away.
```

![Edit System Prompt, with the condition that starts the grading](images/15-assessments/system-prompt.jpg)

### 7. Turn off Guided Prompt

Still on **Prompts**, switch **Guided Prompt** to **Inactive**. When it is active, the chat suggests replies for the learner to select, and those can give the answers away.

![Prompts with Guided Prompt inactive](images/15-assessments/guided-prompt.jpg)

### 8. Let learners use the agent

Open **Settings › Discovery**. A new agent is set to **Admins Only**. Set **Who Can Use This Agent?** to **All Members**, then select **Save**.

![Who Can Use This Agent?](images/15-assessments/discovery.jpg)

### 9. Copy the agent's ID

Open **Settings › Basic** and select the copy button next to **Unique ID**. You paste it into the course in step 12.

![The agent's Unique ID and its copy button](images/15-assessments/agent-id.jpg)

## Part 2: Add the agent to the course

### 10. Create a unit

In the LMS, open **Studio**, select the course, and open its [Outline](07-studio.md#outline). Select **New Unit** in the subsection where the assessment belongs, then name the unit.

![New Unit in the course outline](images/15-assessments/new-unit.jpg)

### 11. Add the ibl.ai Mentor component

Under **Add New Component**, select **Advanced**, then **ibl.ai Mentor**.

![Add New Component, with Advanced highlighted](images/15-assessments/advanced.jpg)

![ibl.ai Mentor in the list of Advanced components](images/15-assessments/component-list.jpg)

### 12. Fill in the component

Select **Edit** on the component, set these fields and leave the others as they are. Then select **Save**.

| Field                | Value                       | Effect                                                                                               |
| -------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Mentor**           | The ID you copied in step 9 | Chooses the agent                                                                                    |
| **Scored**           | **True**                    | Sends the score to the course. **Weight** must be above 0 (it is 1 by default).                      |
| **Is Context Aware** | **True**                    | Lets the agent know which unit the learner is on                                                     |
| **Hide Navbar**      | **True**                    | Hides the agent's own top bar, so only the chat shows                                                |
| **Assessment Mode**  | **True**                    | Marks the unit as an assessment, so the Agent tab opens this agent instead of the course's usual one |

![The Mentor and Scored fields](images/15-assessments/edit-form-top.jpg)

![The Is Context Aware field](images/15-assessments/edit-form-context.jpg)

![The Hide Navbar and Assessment Mode fields](images/15-assessments/edit-form-bottom.jpg)

### 13. Publish the unit

Check the values listed on the component, then select **Publish**. Learners don't see the unit, or later changes to it, until you do.

![The finished component, ready to publish](images/15-assessments/publish.jpg)

## Part 3: Check the completion settings

### 14. Turn on Agent Based Completion

Open [Organization › Advanced](12-organization-admin.md#advanced) and make sure **Agent Based Completion** is on. It applies to the whole organization.

![Agent Based Completion in the Advanced settings](images/15-assessments/organization-advanced.jpg)

### 15. Check the course's agent settings

In Studio, open the course's **Details** and scroll to [Agent & Content Mode](07-studio.md#agent--content-mode).

- **Enable agent content mode** must be ticked, so the course has an **Agent** tab.
- Tick **Enable agent based completion** if the agent should decide when every unit of the course is complete. Otherwise, the course's other units are completed after the default 5-second timer.

Select **Save Changes** if you changed anything.

## Part 4: Try it

1. Select **View Course**, open the course and pick the unit in the outline.
2. Answer the agent's questions on the **Agent** tab.
3. After the last answer, the agent shows the score and the feedback. The unit then gets its check in the outline.

To review the grade, go back to the OS and open the agent's **Grader › Results**. Each grade shows the learner, the score and its status. **Published** means it reached the course. Select **Override** to correct a score. In the LMS, the same results are under the course's **Administration › Grades**. See [Reviewing assessment results](16-assessment-results.md).

![Grader results](images/15-assessments/results.jpg)

## Counting the score in the course grade

The unit completes in any subsection, but its score is part of the course grade only when the subsection is graded. In the Outline, open the subsection's **⋮** menu, select **Configure**, and choose an assignment type.

## If something doesn't work

| What you see                                 | What to check                                                                                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| The grading switch can't be turned on        | Save the **Grading Setup**, and add at least one criterion to the **Rubric**.                                                          |
| The agent never grades                       | Make sure the system prompt says when to grade, and that the grading switch is on. Then start a new chat.                              |
| The agent grades, but the unit isn't checked | Make sure **Lesson Completion** is on in the Grader, and **Agent Based Completion** is on for the organization. Then start a new chat. |
| Learners can't chat with the agent           | Set **Who Can Use This Agent?** to **All Members** (step 8).                                                                           |
| The unit opens the course's usual agent      | Make sure **Assessment Mode** is **True** and the unit is published. Then reload the course.                                           |
| A change to the component doesn't show       | Publish the unit, wait a moment, then reload the course.                                                                               |
| The chat suggests answers                    | Set **Guided Prompt** to **Inactive** on the agent (step 7).                                                                           |

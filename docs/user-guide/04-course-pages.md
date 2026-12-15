# Course pages

`/platform/<tenant>/courses/<course-id>`

Selecting a course card anywhere in the LMS opens its course page. This page tells a prospective learner what the course is about, and is where you enroll or continue learning.

## Course About page

![Course page for an enrolled learner](images/04-courses/course-about-enrolled.jpg)

### Header

- **Category and title**, for example _COURSE · ARTIFICIAL INTELLIGENCE_, then _Foundations of Generative AI_.
- **Short description**: the one-line summary written in Studio.
- **Course image**: the banner or card image.
- **Main action button**:
  - **Enroll Now** if you are not enrolled yet. Enrolling is immediate for free, open courses.
  - **Access Course** if you are enrolled. It opens the [course player](05-course-content.md).
  - **Purchase Now** if the course is on sale and you haven't bought it. See [Buying a course](#buying-a-course). If you see _This isn't available to buy right now._, the course has no price at the moment; ask the course team.
- **Facts bar**: Pacing (_Self-paced_ or _Instructor-paced_), Price, Level, Language, Duration, Effort (hours per week) and Start date. A fact only shows if it was filled in.

### About tab

The About tab shows everything the course team entered in Studio › Details:

- **What you'll learn**: the learning outcomes
- **Skills you'll gain**: skills, plus a **Tags** row

![Skills and description](images/04-courses/course-about-skills.jpg)

- **Course Description** and **Course Overview**, with _About This Course_, _Requirements_ and _Frequently Asked Questions_
- **Instructor**: name, title, organization and biography

![Overview, FAQ and instructor](images/04-courses/course-about-overview-instructor.jpg)

### Syllabus tab

The Syllabus tab lists the course sections. Expand a section to see its units.

![Syllabus tab](images/04-courses/course-syllabus.jpg)

### A course you are not enrolled in

For a course you haven't joined, the page shows **Enroll Now** and only the details that have been filled in.

![Course page for a learner who is not enrolled](images/04-courses/course-about-not-enrolled.jpg)

## Enrolling in a course

1. Open the course from [Home](02-home.md) or [Discover](03-discover.md).
2. Select **Enroll Now**.
3. You see _Enrolled in course successfully_ and the course player opens straight away: on the **Agent** tab if the course has agent content mode on, otherwise on the **Course** tab (see [Taking a course](05-course-content.md)). The course now appears under **Sidebar › Courses** and in your [Gradebook](10-profile.md#gradebook), and its page shows **Access Course** from then on.

Course staff can also enroll learners for you (see [Course administration › Membership](06-course-administration.md#membership)). Admins can invite you to a course (see [Invites](12-organization-admin.md#invites)).

## Buying a course

Some courses have to be bought before you can open them. There are two ways to buy one. Both end on the course page with **Access Course**.

### From the course page

![Course page with the price and the Purchase Now button](images/04-courses/course-about-purchase-now.jpg)

1. Open the course. The facts bar shows its **Price**.
2. Select **Purchase Now**. A window shows the plan: its price, whether you pay once, monthly or yearly, and what it includes. If the course has several plans, choose one.
3. Select **Pay**. You go to Stripe, which handles the payment.
4. Check the course name and the amount, enter your payment details, and select **Pay**.

![The plan window](images/04-courses/course-purchase-window.jpg)

![Stripe checkout](images/04-courses/course-stripe-checkout.jpg)

The _Sandbox_ badge in this screenshot means it was taken with a test account. You won't see it when you pay for real.

After you pay, you come back to the course page. The button now reads **Access Course**, and you can start straight away.

![The course page after buying](images/04-courses/course-about-purchased.jpg)

### From a checkout link

The course team may send you a direct link to the payment page. You can open it without signing in.

![The payment page opened from a checkout link](images/04-courses/course-checkout-link.jpg)

1. Open the link and check the plan and the price.
2. Select **Pay**. If you aren't signed in, sign in, or select **Sign Up** if you don't have an account yet.
3. Pay on Stripe. You then land on the course page, with **Access Course**.

### After you buy

The course is listed in your profile under [Purchases](10-profile.md#purchases), with the plan, the price and the date. You can cancel a monthly or yearly plan there.

## Program pages

`/platform/<tenant>/programs/<program-id>`

A _program_ is a series of courses taken together, which can lead to a program credential. The program page shows:

- the program title, banner and description
- **Courses**: the courses in the series, each linking to its course page
- facts such as level, language, enrollment deadline (_Enroll by_) and credential
- **Enroll Now**, or **Purchase Now** for paid programs. You can also be invited by an admin.

Admins see a settings panel on the same page. It holds:

- description, subject, level, language, topics and tags
- card and banner image URLs, and the URL slug
- start and end dates, and enrollment end
- visibility (_Invitation Only_)
- display price, credential, promotion, and social channels and team

Create programs in [Studio](07-studio.md#creating-a-program).

## Pathway pages

`/platform/<tenant>/pathways/<pathway-id>`

A _pathway_ is a guided sequence of learning content that builds towards a skill or role. Pathways you are enrolled in appear under **Sidebar › Pathways**.

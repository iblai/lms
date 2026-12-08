# Certificates

**Sidebar › Certificates** (Admin mode) · `/platform/<tenant>/certificates`

Define the certificates your courses and programs award, then issue or revoke them. Learners find their certificates under [Profile › Credentials](10-profile.md#credentials) and can share them through a public, verifiable page.

![Certificates list](images/08-certificates/certificates-list.jpg)

## Certificates list

- **Filters**: by **Type** (for example _Course Certificate_), by **Course**, and by **Awarded** (when it is issued, for example _When The Learner Passes The Course_).
- **Search certificates** filters by name.
- Each card shows a preview, the type badge, the certificate name and the course it belongs to.
- **Create Certificate** defines a new certificate.

## Creating a certificate

![Create Certificate dialog](images/08-certificates/create-certificate.jpg)

1. Select **Create Certificate**.
2. Enter a **Name**, for example _Certificate of Completion_, and optionally a **Description** of what the certificate recognises.
3. Choose the **Type**, for example _Course certificate_.
4. Choose **Issue automatically**, for example _When the learner passes the course_. The certificate is then issued as soon as a learner reaches the passing grade. You can still issue it by hand at any time.
5. Under **Courses**, attach the certificate to at least one course. Learners earn it on those courses.
6. Select **Create Certificate**.

## Certificate detail

Select a certificate to open its detail page.

![Certificate detail](images/08-certificates/certificate-detail.jpg)

- **Summary**: the description, type, issuer, award rule and creation date.
- **Earned on**: the courses and programs the certificate is earned for.
- **Issued certificates**: everyone who holds it, with what they earned it for, the issue date and the status. The row icons open the learner's public certificate or **revoke** it. Revoking withdraws the certificate straight away.
- **Issue Certificate**, **Edit** and **Delete** sit at the top right.

## Issuing a certificate by hand

![Issue Certificate dialog](images/08-certificates/issue-certificate.jpg)

1. On the certificate detail page, select **Issue Certificate**.
2. **Earned for** is set to the course or program the certificate is attached to.
3. Under **Learners**, search by name, email or username, then select **+** next to each learner.
4. Select **Issue Certificate**.

You can also issue from a course's [Administration › Certificates](06-course-administration.md#certificates) section.

## The public certificate page

`/certificates/<credential-id>`

Every issued certificate has a public page at this address. Anyone with the link can open it to verify the certificate, without signing in. The verification URL printed on the certificate and the share links in your profile use this address.

If you are signed in to the LMS, the same link opens the certificate inside the app instead, at `/platform/<tenant>/credentials/<credential-id>`. The screenshot shows this in-app view.

![Public certificate page](images/08-certificates/issued-certificate-view.jpg)

- **The certificate itself**: the issuer's logo, the issue date, the learner's name, the course, the certificate type, and a verification URL.
- **Details panel**:
  - who completed it and when
  - a **Verified certificate** badge
  - the issuer and course
  - **Add to LinkedIn Profile**
  - the **Certificate ID**
- **Share**: LinkedIn, Facebook and X buttons, **Copy Link** and **Print**.

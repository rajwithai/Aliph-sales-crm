# Aliph Lead Command Center — User Stories & Build Specification

## 1. Product Overview

**Product Name:** Aliph Lead Command Center  
**Product Type:** Lightweight founder-led sales CRM / lead execution cockpit  
**Primary Users:** Aliph founders, partners, sales/support team members, viewers  
**Primary Market Context:** Riyadh / Saudi enterprise, investor, consultant, government/semi-government, and referral-led business development

Aliph founders and partners are meeting many people in Riyadh to promote Aliph services. They need a very simple web application to manage people they meet, what was discussed, current lead status, next actions, follow-ups, reminders, meetings, commitments, documents shared, and ownership.

This application must not become a complex CRM. It must be a sharp daily execution cockpit.

---

## 2. Product Philosophy

The application should help the team answer every morning:

1. Who should I follow up with today?
2. Which leads are hot?
3. Which meetings are confirmed?
4. Which leads are stuck?
5. Who owns each relationship?
6. What exactly is the next action?
7. Which meetings or proposals can turn into business this week?

Core principle:

> No active lead should exist without an owner, priority, next action, and follow-up date.

The app must be fast, simple, mobile-friendly, and practical for real field usage after meetings, events, WhatsApp conversations, and LinkedIn outreach.

---

## 3. Suggested Tech Stack

Use:

- Next.js
- TypeScript
- Tailwind CSS
- Supabase or PostgreSQL
- Prisma if PostgreSQL is used
- Email/password authentication
- Role-based authorization
- Responsive desktop and mobile UI

Optional later integrations:

- Google Calendar
- Email reminders
- WhatsApp reminders
- OpenAI/Gemini API for AI-assisted meeting note structuring

For v1, keep external integrations simple and optional.

---

## 4. Design Direction

The UI should feel like an executive command center, not a generic CRM.

Design style:

- Dark/navy background
- White text
- Emerald/cyan accents
- Clean cards
- Minimal clicks
- Clear visual priority indicators
- Mobile-first forms
- Fast lead creation
- Professional Saudi enterprise feel

Avoid:

- Heavy CRM clutter
- Too many mandatory fields
- Complex dashboards
- Long forms
- Excessive automation in v1

---

## 5. User Roles

### 5.1 Admin / Founder

Can:

- View all leads
- Create leads
- Edit all leads
- Delete leads if needed
- Assign lead owners
- Manage users
- Update lead stages
- View reports
- View all reminders
- View all meetings
- View all activity

### 5.2 Partner

Can:

- Create leads
- View leads assigned to them
- View shared leads
- Update assigned leads
- Add meeting notes
- Add comments
- Update next actions
- Update follow-up dates
- Add documents shared
- Add commitments

### 5.3 Viewer

Can:

- View dashboard
- View leads
- View reports
- View activities
- Cannot edit critical fields

---

# EPIC 1 — Authentication & Access Control

## Story 1.1 — User Login

**As a** team member,  
**I want** to log in using my email and password,  
**so that** I can securely access the Aliph Lead Command Center.

### Acceptance Criteria

- User can log in with email and password.
- Invalid credentials show a clear error message.
- Logged-in user is redirected to the dashboard.
- Logged-out users cannot access protected pages.
- Session persists until logout or expiration.

---

## Story 1.2 — Role-Based Access

**As an** admin,  
**I want** users to have roles,  
**so that** different team members have appropriate permissions.

### Acceptance Criteria

- Supported roles: Admin, Partner, Viewer.
- Admin can access all pages and actions.
- Partner can create and update assigned/shared leads.
- Viewer can only view information.
- Unauthorized actions are blocked server-side and client-side.

---

# EPIC 2 — Dashboard

## Story 2.1 — Main Dashboard Summary

**As a** founder,  
**I want** to see a high-level dashboard,  
**so that** I understand the current lead situation quickly.

### Acceptance Criteria

Dashboard shows cards for:

- Total leads
- Hot leads
- Follow-ups due today
- Overdue follow-ups
- Meetings this week
- Converted leads
- Long-term nurture leads
- Closed leads
- Leads by owner
- Leads by stage

### Notes

Use clear visual labels. Overdue items should be red. Due today should be amber. Active/upcoming should be blue or green.

---

## Story 2.2 — Dashboard Action Sections

**As a** founder,  
**I want** the dashboard to show action-oriented sections,  
**so that** I know what needs attention immediately.

### Acceptance Criteria

Dashboard includes:

- Today’s Follow-ups
- Overdue Follow-ups
- Hot Leads
- Recently Updated Leads
- Leads With No Next Action
- Proposals Waiting for Response

Each item should link to the lead detail page.

---

# EPIC 3 — Today’s Command Center

## Story 3.1 — Daily Execution View

**As a** founder,  
**I want** a focused “Today’s Command Center” page,  
**so that** I know exactly what to do today.

### Acceptance Criteria

Page shows:

- Today’s follow-ups
- Overdue follow-ups
- Meetings today
- Hot leads
- Stuck leads
- Proposals waiting for response
- Leads with no next action
- Top 5 recommended actions today

---

## Story 3.2 — Top 5 Recommended Actions

**As a** founder,  
**I want** the system to recommend my top 5 actions,  
**so that** I can focus on the most important work first.

### Recommendation Logic

Prioritize:

1. Hot priority leads
2. Overdue follow-ups
3. Proposal sent but no response
4. Meetings happening soon
5. Leads stuck for more than 7 days
6. Qualified leads without discovery meeting
7. Active leads without next action

### Acceptance Criteria

- Show maximum 5 recommended actions.
- Each action includes lead name, company, reason, next action, and owner.
- Each action links to lead detail page.

---

# EPIC 4 — Lead Management

## Story 4.1 — Create Lead

**As a** user,  
**I want** to create a lead quickly,  
**so that** I can capture people I meet without friction.

### Required Fields

- Full name
- Organization / company
- Role / title
- Lead type
- Lead stage
- Lead owner
- Priority
- Lead temperature
- Relationship value
- Next action
- Next follow-up date

### Optional Fields

- Phone
- Email
- LinkedIn URL
- City
- Source
- Tags
- Estimated opportunity value
- Notes

### Acceptance Criteria

- User can create a lead.
- Required fields are validated.
- Active leads cannot be saved without owner, priority, temperature, next action, and follow-up date.
- Converted, Not Relevant / Closed, and Long-Term Nurture leads do not require next action and next follow-up date.
- Lead creation is recorded in activity timeline.

---

## Story 4.2 — Quick Add Lead

**As a** founder or partner,  
**I want** a fast Quick Add Lead form,  
**so that** I can capture a lead immediately after a meeting or event.

### Quick Add Fields

- Name
- Company
- Role
- Phone or LinkedIn
- Lead type
- Priority
- Lead temperature
- Relationship value
- Short note
- Next action
- Follow-up date
- Owner

### Acceptance Criteria

- Quick Add button is always visible on key pages.
- Quick Add works well on mobile.
- Form is short and fast.
- On save, user is taken to the lead detail page or remains on current page with success confirmation.

---

## Story 4.3 — Edit Lead

**As a** user with permission,  
**I want** to edit lead details,  
**so that** information stays accurate.

### Acceptance Criteria

- User can update lead fields based on permission.
- Every important field change is logged in activity timeline.
- Stage, owner, priority, temperature, next action, and follow-up date changes are tracked.

---

## Story 4.4 — Lead Detail Page

**As a** team member,  
**I want** a complete lead detail page,  
**so that** I understand the relationship and next steps quickly.

### Lead Detail Must Show

- Lead summary card
- Current stage
- Priority
- Lead temperature
- Relationship value
- Owner
- Next action
- Next follow-up date
- Contact details
- Opportunity type
- Decision role
- Influence level
- Notes
- Meeting history
- Comments
- Commitments
- Documents shared
- Activity timeline
- Attachments/links section

### Quick Actions

- Add meeting note
- Change stage
- Update next action
- Set follow-up date
- Mark as hot
- Mark converted
- Mark closed
- Assign to partner
- Add calendar event
- Copy WhatsApp message
- Copy LinkedIn message
- Copy email message

---

# EPIC 5 — Lead Stages & Pipeline

## Story 5.1 — Lead Stages

**As a** founder,  
**I want** clear lead stages,  
**so that** every lead has a known position in the sales/networking process.

### Exact Stages

1. New Contact  
   Meaning: Person added but no serious discussion yet.

2. First Conversation Done  
   Meaning: Initial discussion happened. Need to judge relevance.

3. Qualified  
   Meaning: Person has clear business relevance, budget, influence, access, or strong network value.

4. Need Discovery Meeting  
   Meaning: We need a deeper meeting to understand pain point or opportunity.

5. Solution Fit Identified  
   Meaning: We know which Aliph service/product can help them.

6. Meeting Confirmed  
   Meaning: A meeting/call/demo/discovery session is scheduled.

7. Proposal / Demo Needed  
   Meaning: Need to send proposal, deck, demo, or use case.

8. Proposal Sent  
   Meaning: Proposal or company profile has been shared.

9. Follow-up Required  
   Meaning: Waiting for response or next discussion.

10. Negotiation / Decision  
    Meaning: Pricing, scope, pilot, partnership, or decision discussion is active.

11. Converted  
    Meaning: Became client, paid pilot, investor, serious partner, or confirmed business opportunity.

12. Long-Term Nurture  
    Meaning: Not immediate, but useful relationship for future.

13. Not Relevant / Closed  
    Meaning: No need to pursue now.

---

## Story 5.2 — Stage Board / Kanban View

**As a** founder,  
**I want** a stage board,  
**so that** I can see leads grouped by stage.

### Acceptance Criteria

- Leads are grouped by stage.
- Each card shows name, company, priority, owner, next action, and follow-up date.
- Stage can be updated from dropdown.
- Drag-and-drop is optional. If drag-and-drop adds complexity, use dropdown first.

---

# EPIC 6 — Follow-Up System

## Story 6.1 — Follow-Up Page

**As a** team member,  
**I want** a dedicated follow-up page,  
**so that** I can manage all pending actions.

### Acceptance Criteria

Follow-up page includes filters:

- My follow-ups
- All follow-ups
- Due today
- Overdue
- Upcoming in 3 days
- Hot leads only
- No next action assigned

Each row/card should show:

- Lead name
- Company
- Owner
- Priority
- Next action
- Follow-up date
- Stage

---

## Story 6.2 — Follow-Up Validation

**As a** founder,  
**I want** every active lead to have a follow-up date,  
**so that** no lead is forgotten.

### Acceptance Criteria

- Active lead cannot be saved without follow-up date.
- Exceptions: Converted, Not Relevant / Closed, Long-Term Nurture.
- Leads missing follow-up date should appear in warning lists.

---

# EPIC 7 — Reminder System

## Story 7.1 — In-App Reminders

**As a** lead owner,  
**I want** reminders for important actions,  
**so that** I do not miss follow-ups or meetings.

### Reminder Triggers

Create in-app reminders for:

- Follow-up due today
- Follow-up overdue
- Meeting tomorrow
- Meeting in 1 hour
- Hot lead not updated for 3 days
- Proposal sent but no response for 2 days
- Lead stuck in same stage for more than 7 days
- Active lead missing next action
- Active lead missing follow-up date

### Reminder Fields

- Lead
- Owner
- Reminder type
- Due date/time
- Status: Pending / Done / Snoozed / Dismissed

### Acceptance Criteria

- Reminders appear on dashboard and reminder section.
- User can mark reminder as done.
- User can snooze reminder.
- Overdue reminders are visually highlighted.

---

# EPIC 8 — Meetings & Calendar

## Story 8.1 — Meeting Confirmed Stage

**As a** founder,  
**I want** confirmed meetings to be clearly marked,  
**so that** the team can prepare and attend on time.

### Acceptance Criteria

- Lead can be moved to Meeting Confirmed stage.
- When moved to Meeting Confirmed, app prompts user to add calendar event.
- Meeting appears on Meetings page.

---

## Story 8.2 — Create Calendar Event

**As a** team member,  
**I want** to create a calendar event from a lead,  
**so that** confirmed meetings are not forgotten.

### Calendar Event Fields

- Title: Aliph Meeting - [Company] - [Person Name]
- Meeting type
- Date/time
- Location or meeting link
- Internal participants
- External participants
- Agenda
- Current lead stage
- Lead owner
- Desired meeting outcome
- Lead detail page URL

### Meeting Type Options

- Discovery Meeting
- Demo
- Investor Meeting
- Partner Meeting
- Follow-up Call
- Internal Review

### Implementation Options

For v1, implement one of these:

- Generate downloadable `.ics` calendar file
- Generate Google Calendar event URL
- If OAuth is already configured, create Google Calendar event directly

Do not make complex Google Calendar OAuth mandatory for v1.

---

## Story 8.3 — Meetings Page

**As a** founder,  
**I want** a Meetings page,  
**so that** I can see all confirmed and upcoming meetings.

### Acceptance Criteria

Meetings page shows:

- Today’s meetings
- Upcoming meetings
- Past meetings
- Meeting type
- Lead name
- Company
- Owner
- Agenda
- Desired outcome

---

# EPIC 9 — Meeting Notes

## Story 9.1 — Add Meeting Note

**As a** team member,  
**I want** to add meeting notes to a lead,  
**so that** the full discussion history is preserved.

### Meeting Note Fields

- Meeting date
- Meeting type
- Participants
- Agenda discussed
- Pain points identified
- Aliph services discussed
- Opportunity type
- Key decision-maker status
- Outcome
- Next step
- Created by

### Meeting Type Options

- In-person meeting
- Phone call
- WhatsApp discussion
- LinkedIn chat
- Zoom / Google Meet
- Event conversation
- Referral conversation
- Internal review

### Acceptance Criteria

- User can add multiple meeting notes to each lead.
- Meeting note appears in lead detail page.
- Adding a meeting note creates an activity timeline entry.

---

## Story 9.2 — One-Click Post-Meeting Update

**As a** founder,  
**I want** quick meeting outcome buttons,  
**so that** I can update the lead quickly after a meeting.

### Outcome Buttons

- Interested
- Need Proposal
- Need Demo
- Need Internal Discussion
- Asked to Follow Up Later
- Introduced Another Person
- Not Relevant
- Converted

### Acceptance Criteria

- Selecting an outcome suggests updated lead stage.
- Selecting an outcome suggests next action.
- Selecting an outcome suggests follow-up date.
- User can accept or edit the suggestions.

### Example

If outcome = Need Proposal:

- Suggested stage: Proposal / Demo Needed
- Suggested next action: Send proposal
- Suggested follow-up date: Tomorrow

---

# EPIC 10 — Commitments

## Story 10.1 — Add Commitment

**As a** user,  
**I want** to track promises made by us and by the lead,  
**so that** commitments are not forgotten.

### Commitment Fields

- Lead ID
- Commitment type: We promised / They promised
- Description
- Owner
- Due date
- Status: Pending / Done / Delayed / Cancelled
- Created by
- Created date

### Examples: We Promised

- Send company profile
- Share GRC use case
- Arrange demo
- Introduce CTO
- Send pricing

### Examples: They Promised

- Share contact of CIO
- Discuss internally
- Send NDA
- Confirm meeting slot
- Review proposal

### Acceptance Criteria

- Commitments appear on lead detail page.
- Pending overdue commitments appear in dashboard warnings.
- Completing commitment adds activity timeline entry.

---

# EPIC 11 — Documents Shared Tracker

## Story 11.1 — Track Shared Documents

**As a** team member,  
**I want** to track which documents were shared,  
**so that** we know exactly what each lead has received.

### Document Options

- Company Profile
- Pitch Deck
- GRC Deck
- Healthcare Deck
- Proposal
- Pricing
- Demo Link
- Case Study
- NDA
- Other

### Fields

- Lead ID
- Document name
- Document type
- Sent date
- Sent by
- Shared through: WhatsApp / Email / LinkedIn / In-person
- Response received: Yes / No
- Notes

### Acceptance Criteria

- Documents shared appear on lead detail page.
- Proposal sent should update or suggest lead stage to Proposal Sent.
- Documents shared should be recorded in activity timeline.

---

# EPIC 12 — Relationship Map

## Story 12.1 — Relationship Intelligence

**As a** founder,  
**I want** to know the relationship value of every contact,  
**so that** I can prioritize people who can open doors.

### Fields

- Introduced by
- Connected to
- Can introduce us to
- Decision role
- Influence level
- Relationship value

### Decision Role Options

- Decision Maker
- Influencer
- Recommender
- Gatekeeper
- Investor
- Connector
- Unknown

### Influence Level Options

- High
- Medium
- Low
- Unknown

### Relationship Value Options

- Can become client
- Can introduce client
- Can influence decision
- Can invest
- Can partner
- Can provide market knowledge
- Low value

### Acceptance Criteria

- Relationship data appears on lead detail page.
- Relationship value is visible in lead list.
- Relationship value can be used as a filter.

---

# EPIC 13 — Message Templates

## Story 13.1 — Copy-Ready Follow-Up Messages

**As a** founder or partner,  
**I want** copy-ready WhatsApp, LinkedIn, and email messages,  
**so that** I can follow up quickly without writing from scratch.

### Acceptance Criteria

- Lead detail page has buttons:
  - Copy WhatsApp Message
  - Copy LinkedIn Message
  - Copy Email
- Messages are generated using:
  - Lead name
  - Company
  - Lead stage
  - Meeting outcome
  - Next action
  - Aliph service discussed
  - Opportunity type
- App does not send messages automatically in v1.
- Copy action copies message to clipboard.

### Example Message After First Meeting

Hi [Name], it was great meeting you today.

As discussed, Aliph helps organizations use AI while keeping sensitive business data protected through a sovereign/private AI architecture.

I’m sharing our profile here. Let’s schedule a short discovery call this week to explore where this can fit for your team.

### Example Proposal Follow-Up

Hi [Name], just following up on the Aliph proposal I shared.

Based on our discussion, I believe the strongest starting point is a small pilot around [use case]. Happy to walk you through it this week.

---

# EPIC 14 — Search, Filters & Views

## Story 14.1 — Search Leads

**As a** user,  
**I want** to search leads,  
**so that** I can quickly find a person or company.

### Search Fields

Search by:

- Name
- Company
- Title
- Notes
- Tags

---

## Story 14.2 — Filter Leads

**As a** user,  
**I want** filters,  
**so that** I can focus on specific lead groups.

### Filters

- Stage
- Owner
- Priority
- Lead temperature
- Lead type
- Source
- Opportunity type
- Follow-up status
- City
- Tag
- Relationship value

---

## Story 14.3 — Lead List View

**As a** user,  
**I want** a clean lead list,  
**so that** I can scan leads quickly.

### Lead List Columns / Card Fields

- Name
- Company
- Title
- Stage
- Priority
- Temperature
- Relationship value
- Owner
- Next action
- Follow-up date
- Last updated

### Acceptance Criteria

- Desktop uses table view.
- Mobile uses card view.
- Clicking a lead opens detail page.

---

# EPIC 15 — Reports

## Story 15.1 — Basic Reports

**As a** founder,  
**I want** basic reports,  
**so that** I can understand progress without complex analytics.

### Reports

- Leads by stage
- Leads by owner
- Leads by source
- Leads by opportunity type
- Hot leads
- Conversion count
- Follow-ups completed
- Overdue follow-ups
- Proposals sent
- Meetings completed
- Documents shared

### Acceptance Criteria

- Reports are simple and visual.
- Reports use existing lead data.
- No advanced forecasting required in v1.

---

# EPIC 16 — AI-Assisted Notes Placeholder

## Story 16.1 — AI Meeting Note Structuring

**As a** founder,  
**I want** to paste rough meeting notes,  
**so that** the system can structure them into useful fields.

### Example Input

Met Ahmed from XYZ Consulting at CODE Riyadh. He works with healthcare clients. Interested in sovereign AI and may introduce us to a hospital CIO. Need to send profile and follow up Sunday.

### Expected Structured Output

- Agenda discussed
- Pain points
- Opportunity
- Suggested lead stage
- Suggested priority
- Suggested relationship value
- Suggested next action
- Suggested follow-up date

### Acceptance Criteria

- Implement this as a service layer.
- Use mock logic in v1.
- Keep it ready for OpenAI/Gemini integration later using environment variables.
- Do not require paid API integration for v1.

---

# EPIC 17 — Team Collaboration

## Story 17.1 — Lead Comments

**As a** team member,  
**I want** to comment on leads,  
**so that** internal discussion is captured.

### Fields

- Comment text
- Created by
- Created date
- Is private

### Acceptance Criteria

- Comments appear on lead detail page.
- Private comments are visible only to internal users.
- Comment added creates timeline activity.

---

## Story 17.2 — Internal Notes

**As a** partner,  
**I want** to add internal notes,  
**so that** I can capture honest observations not meant for external sharing.

### Example Notes

- He sounded interested but may not have budget.
- Strong connector for healthcare sector.
- Do not push pricing yet.
- Ask Mohammed to follow up because he has stronger local context.

### Acceptance Criteria

- Internal notes are clearly marked as internal.
- Internal notes do not appear in exported/shared messages.

---

# EPIC 18 — Activity Timeline

## Story 18.1 — Automatic Activity Logging

**As a** user,  
**I want** every important action logged,  
**so that** the team has a clear history of each lead.

### Activities to Log

- Lead created
- Stage changed
- Owner changed
- Meeting note added
- Comment added
- Next action updated
- Follow-up date changed
- Priority changed
- Lead temperature changed
- Calendar meeting added
- Document shared
- Commitment added
- Commitment completed
- Converted
- Closed

### Acceptance Criteria

- Timeline appears on lead detail page.
- Newest activity appears first.
- Activity includes date/time and user.

---

# EPIC 19 — Data Model

## Story 19.1 — Database Schema

**As a** developer,  
**I want** a clear database schema,  
**so that** the application is structured properly.

### Users

- id
- name
- email
- role
- createdAt
- updatedAt

### Leads

- id
- fullName
- organization
- title
- phone
- email
- linkedinUrl
- city
- leadType
- stage
- priority
- temperature
- relationshipValue
- decisionRole
- influenceLevel
- opportunityType
- source
- tags
- estimatedValue
- ownerId
- createdById
- nextAction
- nextFollowUpDate
- notes
- internalNotes
- createdAt
- updatedAt

### MeetingNotes

- id
- leadId
- meetingDate
- meetingType
- participants
- agendaDiscussed
- painPoints
- aliphServicesDiscussed
- opportunityType
- decisionMakerStatus
- outcome
- nextStep
- createdById
- createdAt
- updatedAt

### Activities

- id
- leadId
- type
- description
- oldValue
- newValue
- createdById
- createdAt

### Comments

- id
- leadId
- comment
- isPrivate
- createdById
- createdAt

### Commitments

- id
- leadId
- commitmentType
- description
- ownerId
- dueDate
- status
- createdById
- createdAt
- updatedAt

### DocumentsShared

- id
- leadId
- documentName
- documentType
- sentDate
- sentById
- sharedThrough
- responseReceived
- notes
- createdAt
- updatedAt

### CalendarEvents

- id
- leadId
- title
- meetingType
- startDateTime
- endDateTime
- locationOrLink
- internalParticipants
- externalParticipants
- agenda
- desiredOutcome
- calendarUrl
- icsFileUrl
- createdById
- createdAt
- updatedAt

### Reminders

- id
- leadId
- ownerId
- reminderType
- dueDateTime
- status
- createdAt
- updatedAt

### AttachmentsOrLinks

- id
- leadId
- title
- url
- type
- createdById
- createdAt

---

# EPIC 20 — Seed Data

## Story 20.1 — Seed Sample Leads

**As a** developer,  
**I want** sample seed data,  
**so that** the application can be tested immediately.

### Sample Lead Types

Create seed data for:

- Healthcare CIO
- GRC consultant
- Saudi investor
- Hotel group operations head
- Government digital transformation contact
- Referral partner
- Enterprise CTO
- Consulting partner

### Acceptance Criteria

- Seed data includes different stages.
- Seed data includes follow-up dates.
- Seed data includes meeting notes.
- Seed data includes at least some hot leads and overdue follow-ups.

---

# EPIC 21 — Security & Quality

## Story 21.1 — Secure Routes

**As an** admin,  
**I want** protected routes and server-side validation,  
**so that** business data is secure.

### Acceptance Criteria

- Users must log in to access the app.
- API routes are protected.
- Role permissions are checked server-side.
- Database keys are not exposed in frontend.
- Environment variables are used.
- User input is validated.

---

## Story 21.2 — Production Readiness

**As a** founder,  
**I want** a clean working v1,  
**so that** my team can start using it immediately.

### Final Deliverables

- Complete working application
- Clean folder structure
- Database schema
- Seed script
- Setup instructions
- Environment variable example
- README
- Responsive UI
- No broken placeholder pages
- No unnecessary complex CRM features

---

# 22. Fixed Option Lists

## Lead Type Options

- Enterprise Prospect
- Investor
- Strategic Partner
- Consultant
- Government / Semi-Government
- Referral Source
- Vendor / Enabler
- Influencer / Network
- Other

## Priority Options

- Hot
- Warm
- Normal
- Low

## Lead Temperature

- 1 = Low value
- 2 = Weak or unclear
- 3 = Useful but needs nurturing
- 4 = Strong opportunity
- 5 = Very hot / immediate business potential

## Lead Source Options

- Event
- LinkedIn
- Referral
- Direct Meeting
- WhatsApp
- Cold Outreach
- Existing Network
- Other

## Next Action Options

- Send company profile
- Send proposal
- Send WhatsApp message
- Send LinkedIn message
- Send email
- Schedule discovery call
- Schedule demo
- Arrange partner meeting
- Ask for referral
- Prepare proposal
- Wait for response
- Follow up
- Add calendar meeting
- Close lead
- Other

## Opportunity Type Options

- Sovereign AI Chat
- Private Enterprise AI
- GRC AI Agents
- Healthcare AI
- AI Enablement / Training
- Custom AI Agent Development
- Data Privacy / AI Governance
- Investor / Funding
- Partnership
- Referral
- Other

---

# 23. Build Priorities

## Must-Have for V1

1. Login and roles
2. Dashboard
3. Today’s Command Center
4. Quick Add Lead
5. Lead List
6. Lead Detail Page
7. Lead Stages
8. Follow-up System
9. In-App Reminders
10. Meeting Notes
11. Calendar event generation using `.ics` or Google Calendar URL
12. Commitments
13. Documents Shared Tracker
14. Activity Timeline
15. Search and Filters
16. Basic Reports

## Should-Have

1. AI-assisted meeting note structuring with mock service
2. Message templates
3. Relationship map
4. Internal notes
5. Stuck lead detection

## Do Not Build in V1

- Full email inbox sync
- Full WhatsApp API integration
- Complex sales forecasting
- Invoice management
- Payment tracking
- Complicated automation workflows
- Complex permission matrix
- Heavy AI scoring

---

# 24. Final Product Rule

Every active lead must move toward one of these outcomes:

- Converted
- Proposal/Demo
- Follow-up
- Referral
- Long-Term Nurture
- Closed

If a lead does not have a next action, the system should treat it as an operational problem.

The application should not be a database of contacts.
It should be a daily execution system for converting relationships into business.

---

# 25. Additional Practical V1 Stories — Recommended Addendum

These stories should be included to make the application more reliable for real founder-led field sales usage.

---

# EPIC 22 — Duplicate Detection

## Story 22.1 — Detect Possible Duplicate Leads

**As a** founder or partner,  
**I want** the system to warn me when I may be creating a duplicate lead,  
**so that** the team does not create multiple records for the same person or company.

### Duplicate Matching Logic

Check possible duplicates using:

- Same or similar full name
- Same phone number
- Same email
- Same LinkedIn URL
- Same company + similar name

### Acceptance Criteria

- When creating or quick-adding a lead, system shows possible duplicates before saving.
- User can choose to continue creating a new lead or open the existing lead.
- Duplicate warning does not block saving completely.
- Duplicate check works in Quick Add Lead and full Create Lead form.

---

# EPIC 23 — Import / Export

## Story 23.1 — Export Leads

**As an** admin or founder,  
**I want** to export leads,  
**so that** I can back up data, review it in Excel, or share selected data internally.

### Acceptance Criteria

- Admin can export leads to CSV.
- Export supports current filters.
- Export includes key fields only by default.
- Internal notes should be excluded unless admin explicitly selects “include internal notes.”

---

## Story 23.2 — Import Leads

**As an** admin,  
**I want** to import leads from CSV,  
**so that** existing contacts can be added quickly.

### Acceptance Criteria

- Admin can upload CSV.
- System validates required fields.
- System shows import preview before saving.
- System detects possible duplicates.
- Failed rows show clear error messages.

---

# EPIC 24 — Meeting Preparation

## Story 24.1 — Meeting Preparation View

**As a** founder,  
**I want** a meeting preparation view,  
**so that** I can enter every meeting with clarity and confidence.

### Meeting Preparation Fields

- Meeting goal
- Person background
- Company background
- Last discussion summary
- Pain point
- Relevant Aliph pitch
- Proof/example to mention
- Questions to ask
- Desired next step
- Documents to carry/send

### Acceptance Criteria

- Meeting preparation view is available from lead detail page and Meetings page.
- It pulls latest lead data, previous meeting notes, commitments, and documents shared.
- User can edit preparation notes before the meeting.
- Preparation notes are internal only.

---

# EPIC 25 — Bulk Actions

## Story 25.1 — Bulk Update Leads

**As an** admin or founder,  
**I want** to update multiple leads at once,  
**so that** I can clean or organize lead data quickly.

### Bulk Actions

- Assign owner
- Change stage
- Change priority
- Add tag
- Mark as Long-Term Nurture
- Mark as Closed

### Acceptance Criteria

- Admin can select multiple leads from list view.
- Bulk action requires confirmation.
- Bulk changes are recorded in activity timeline for each lead.
- Viewer cannot perform bulk actions.

---

# EPIC 26 — Timezone & Local Date Handling

## Story 26.1 — Riyadh Timezone Default

**As a** Riyadh-based team,  
**I want** all meetings and follow-ups to use Riyadh time by default,  
**so that** reminders and calendar events are accurate.

### Acceptance Criteria

- Default timezone is Asia/Riyadh.
- User can optionally change timezone in profile/settings.
- Calendar `.ics` files and Google Calendar URLs use the correct date/time.
- Dashboard due/overdue logic uses the configured timezone.

---

# EPIC 27 — Notification Preferences

## Story 27.1 — User Notification Preferences

**As a** team member,  
**I want** to control reminder preferences,  
**so that** I receive useful alerts without noise.

### Preferences

- Show in-app reminders
- Daily summary reminder
- Meeting reminder timing: 1 hour before / 3 hours before / 1 day before
- Overdue follow-up reminders
- Hot lead inactivity reminders

### Acceptance Criteria

- Users can configure basic notification preferences.
- In-app reminders respect these preferences where applicable.
- Admin can still see all overdue/stuck operational issues.

---

# EPIC 28 — Attachment Uploads

## Story 28.1 — Upload Attachments to Lead

**As a** team member,  
**I want** to upload or attach files to a lead,  
**so that** proposals, decks, signed documents, and notes can be stored with the relationship.

### Supported Attachment Types

- PDF
- DOC/DOCX
- PPT/PPTX
- Image
- External URL

### Acceptance Criteria

- User can attach files or external links to a lead.
- Attachment shows title, type, uploaded by, and uploaded date.
- Large file handling should follow storage provider limits.
- Attachments are visible on lead detail page.

---

# EPIC 29 — Lead Health Status

## Story 29.1 — Automatic Lead Health Indicator

**As a** founder,  
**I want** every lead to show a simple health status,  
**so that** I can instantly see which leads are healthy, risky, or neglected.

### Health Status Options

- Healthy
- Needs Attention
- At Risk
- Stuck
- Closed

### Suggested Logic

- Healthy: active lead has next action and future follow-up date.
- Needs Attention: follow-up due today or missing minor information.
- At Risk: follow-up overdue or hot lead inactive for 3 days.
- Stuck: no stage movement for more than 7 days.
- Closed: Converted, Long-Term Nurture, or Not Relevant / Closed.

### Acceptance Criteria

- Health status appears on lead list, lead detail, and dashboard.
- Health status is automatically calculated.
- User does not manually select health status.

---

# EPIC 30 — Simple Audit & Change Safety

## Story 30.1 — Protect Critical Lead Changes

**As a** founder,  
**I want** critical changes to be confirmed and logged,  
**so that** important lead data is not accidentally lost.

### Critical Changes

- Mark Converted
- Mark Closed
- Delete lead
- Change owner
- Bulk update

### Acceptance Criteria

- Critical changes require confirmation.
- Delete should be soft delete where possible.
- Critical changes are logged in activity timeline.
- Admin can view deleted/archived leads if soft delete is implemented.

---

# EPIC 31 — Mobile Usage Optimization

## Story 31.1 — Field Usage Mobile UX

**As a** founder or partner,  
**I want** the app to be easy to use on mobile immediately after meetings,  
**so that** I can update leads before context is forgotten.

### Acceptance Criteria

- Quick Add Lead works smoothly on mobile.
- Post-meeting update works smoothly on mobile.
- Large text areas are easy to type into.
- Buttons are large enough for mobile touch.
- Lead cards are readable without horizontal scrolling.
- Critical actions are not hidden in complex menus.

---

# EPIC 32 — Data Ownership & Organization Boundary

## Story 32.1 — Organization-Level Data Boundary

**As an** admin,  
**I want** all leads to belong to an organization/workspace,  
**so that** future multi-team or multi-company usage remains safe.

### Acceptance Criteria

- Every user belongs to an organization/workspace.
- Every lead belongs to an organization/workspace.
- Users can only access leads within their organization/workspace.
- This can be simple in v1 but should be included in the data model to avoid rework later.

### Suggested Schema Addition

Organizations:
- id
- name
- createdAt
- updatedAt

Add organizationId to:
- Users
- Leads
- Activities
- MeetingNotes
- Commitments
- DocumentsShared
- CalendarEvents
- Reminders

---

# 33. Updated V1 Priority Recommendation

## Must-Have for Practical V1

1. Login and roles
2. Organization/workspace boundary
3. Dashboard
4. Today’s Command Center
5. Quick Add Lead
6. Duplicate detection
7. Lead List
8. Lead Detail Page
9. Lead Stages
10. Follow-up System
11. In-App Reminders
12. Meeting Notes
13. Meeting Preparation View
14. Calendar event generation using `.ics` or Google Calendar URL
15. Commitments
16. Documents Shared Tracker
17. Attachment/link support
18. Activity Timeline
19. Search and Filters
20. Basic Reports
21. Export leads to CSV
22. Mobile-optimized field usage

## Should-Have

1. AI-assisted meeting note structuring with mock service
2. Message templates
3. Relationship map
4. Internal notes
5. Stuck lead detection
6. Lead health indicator
7. Bulk actions
8. Import leads from CSV
9. Notification preferences

## Still Do Not Build in V1

- Full email inbox sync
- Full WhatsApp API integration
- Complex sales forecasting
- Invoice management
- Payment tracking
- Complicated automation workflows
- Heavy AI scoring

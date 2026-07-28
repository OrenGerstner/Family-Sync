\# family-sync — Claude Code Build Requirements



\## 1. Product Overview



Build a browser-based Progressive Web App called \*\*family-sync\*\*.



\*\*family-sync\*\* is a shared household command center for:



1\. Family schedule visibility.

2\. Pet daily care and medication tracking.

3\. Real-time grocery list.

4\. Special project planning.

5\. Adding family and individual activities.

6\. Landscape kiosk use on a 9.7-inch iPad.

7\. Mobile use on personal phones.



The app should be a \*\*single responsive PWA\*\*, but the kiosk experience must be explicitly optimized for \*\*iPad 9.7-inch landscape display\*\*.



Primary kiosk hardware:



```text

iPad 9.7-inch tablet

Landscape orientation

Browser-based full-screen PWA

Used as the shared kitchen command center

```



Secondary devices:



```text

iOS/Android phones

Mobile browser or installed PWA

```



Recommended GitHub repo name:



```text

family-sync

```



Recommended GitHub short description:



```text

A family dashboard PWA for calendars, pet care, groceries, and household projects.

```



\---



\## 2. Main Profiles



The household must support configurable family member profiles.



Do \*\*not\*\* hardcode names like Mom, Dad, or Son.



During first-run setup, the user should be able to define each family member’s:



```text

display name

avatar

color

calendar mapping

sort order

permissions

```



Example configured profiles may be:



```text

Oren

Orit

Nitzan

Luna

```



But the app must support any names.



Luna is the default pet profile, but even Luna’s name should be editable in Settings/Admin.



The setup flow should seed:



```text

Family Member 1

Family Member 2

Family Member 3

Luna

```



The user can rename them during setup.



Important:



```text

The 17-year-old family member should be treated as a normal family member.

Do not implement child-protection, parental-control, or age-restriction logic.

```



Luna is a pet profile, not a login user.



Each profile should support:



```text

display\_name

profile\_type: family\_member | pet

avatar image upload

avatar fallback emoji

avatar fallback initials

profile color

calendar mapping

active/inactive state

sort order

```



Uploaded avatars should be stored in Supabase Storage.



Recommended storage path:



```text

profile-avatars/{household\_id}/{profile\_id}.webp

```



If no uploaded image exists, use emoji or initials as fallback.



\---



\## 3. High-Level Architecture



Use this architecture:



```text

Frontend PWA

&#x20; React + Vite + TypeScript + Tailwind



Hosting

&#x20; Vercel recommended for frontend hosting



Backend

&#x20; Supabase Auth

&#x20; Supabase Postgres

&#x20; Supabase Realtime

&#x20; Supabase Storage

&#x20; Supabase Edge Functions

&#x20; Supabase scheduled jobs / cron



External Integration

&#x20; Google Calendar API

```



The clean mental model:



```text

Google Calendar = external calendar source and destination

Supabase = operational source of truth for family-sync

Kiosk = large shared family viewer and quick input surface

Phones = individual action/input devices

Realtime = keeps everyone synchronized

```



Do not make the frontend talk directly to Google Calendar.



All Google Calendar reads and writes should happen server-side through Supabase Edge Functions.



\---



\## 4. Required App Routes



Create these routes:



```text

/kiosk

/mobile

/pet

/groceries

/projects

/admin

```



\### `/kiosk`



Landscape iPad route.



The kiosk must have three compact icon tabs:



```text

📅 Schedule Viewer

🧰 Special Projects

🛒 Grocery

```



The tabs should be compact \*\*icons\*\*, not large full-width buttons.



The default active tab is:



```text

Schedule Viewer

```



\### `/mobile`



Phone-first dashboard for active family member.



\### `/pet`



Pet care actions and history.



If the pet profile is renamed, the UI should use the configured pet name instead of hardcoded “Luna,” except where seeded defaults are used.



\### `/groceries`



Full grocery list.



\### `/projects`



Special projects and task planning.



\### `/admin`



Setup, profile management, calendar mapping, sync settings, and kiosk settings.



\---



\## 5. Kiosk Requirements



The kiosk is the central home display.



It must be:



```text

Landscape-first

Optimized for iPad 9.7-inch landscape

High-contrast

Touch-friendly

Readable on a kitchen counter/tablet stand

Compact enough to preserve four calendar columns

```



The kiosk should not collapse the family calendar into a sequential list on supported iPad landscape screen sizes.



The Schedule Viewer tab must show all configured calendar profiles in parallel:



```text

Configured Family Member 1 | Configured Family Member 2 | Configured Family Member 3 | Luna/Pet

```



Example after setup:



```text

Oren | Orit | Nitzan | Luna

```



Use a compact day timeline layout where events align by time across the four columns.



Because the kiosk is a 9.7-inch iPad, the UI must prioritize:



```text

parallel awareness first

details on tap

short event titles

compact event cards

minimal vertical chrome

truncated text when necessary

```



Do not assume an 18.4-inch screen.



\### Kiosk navigation



Use compact icon tabs:



```text

📅 Schedule

🧰 Projects

🛒 Grocery

```



The tabs should be visually clear but must not consume too much vertical space.



\### Kiosk session



The kiosk should use a persistent kiosk session.



The kiosk can view all family information.



The kiosk may add activities, groceries, pet care logs, and project tasks.



For actions that write to Google Calendar or perform destructive edits, use one of these:



```text

quick profile selector

optional household PIN

admin PIN if configured

```



Do not implement kid restrictions.



This protection is for the shared kiosk device, not because of a family member’s age.



\---



\## 6. Kiosk Schedule Viewer



The Schedule Viewer is the default kiosk tab.



It must show:



```text

Compact header with date/time and sync status

Compact icon tabs

Thin Pet Daily Pill status strip

Parallel day calendar with four columns

Add Activity button

```



\### iPad 9.7-inch layout requirements



The default iPad landscape kiosk view should attempt to show all four calendar columns at once.



Use a layout similar to:



```text

| Time | Oren | Orit | Nitzan | Luna |

| 8 AM | ...  | ...  | ...    | ...  |

| 9 AM | ...  | ...  | ...    | ...  |

```



Each event card should be compact.



Example compact event card:



```text

8:30 Pilates

```



Instead of a large event card like:



```text

8:30–10:00

Pilates

Studio · 60 min

```



Tapping an event should open a detail popover/modal with full event details.



\### Pet Daily Pill strip



This must be a thin horizontal box above the calendar.



Use the configured pet name. Default pet name is Luna.



If the pet is named Luna, it should say:



```text

Luna Daily Pill   ✓

given by Oren · 7:12 AM

```



The main text should be prominent, but the “given by…” text should be smaller.



Example layout:



```text

\[Luna Daily Pill] \[✓]                         given by Oren · 7:12 AM

```



If not given yet:



```text

Luna Daily Pill   !

not given yet today

```



If the pet profile is renamed, replace “Luna” with the configured pet name.



\### Parallel calendar



Show four columns:



```text

Configured family profile 1

Configured family profile 2

Configured family profile 3

Pet profile

```



Each column should have:



```text

uploaded avatar or fallback

configured display name

today’s events

profile color

```



Events should align by time across the day.



Family events may span multiple relevant family member columns.



Examples:



```text

Family lunch planning

&#x20; spans selected family member columns



Pet vet appointment

&#x20; appears in pet column



Individual appointment

&#x20; appears in selected person’s column



Brother Visit: Clean pantry

&#x20; appears as project task calendar block

```



\---



\## 7. Kiosk Add Activity



The kiosk must support adding activities.



There should be a visible but compact:



```text

\+ Add Activity

```



button on the Schedule Viewer tab.



When tapped, open a large touch-friendly form.



The form should allow:



```text

Activity title

Activity type

Date

Start time

End time

Who it is for

Calendar destination

Notes

Sync behavior

Created by profile

```



Activity types:



```text

family

individual

pet

project

```



\### Family activity



Example:



```text

Family lunch planning

Saturday 07/04

1:00–1:45 PM

```



Behavior:



```text

Create activity in app

Sync to Family Google Calendar

Display across relevant family member columns

```



\### Individual activity



Example:



```text

Oren appointment

Saturday 07/04

2:00–2:45 PM

```



Behavior:



```text

Create activity in app

Sync to selected person’s Google Calendar

Display in selected person’s column

```



\### Pet activity



Example:



```text

Luna vet appointment

Monday 07/06

9:00 AM

```



Behavior:



```text

Create activity in app

Sync to pet’s dedicated calendar

Display in pet column

```



\### Project activity



Example:



```text

Brother Visit: Clean pantry

Saturday 07/04

10:00–11:30 AM

Assigned to Orit

```



Behavior:



```text

Create or update project task

Optionally create calendar event

Display on Schedule Viewer as project block

```



\### Calendar write-back



The app must support creating Google Calendar events from kiosk-created activities.



Do not write directly from frontend to Google.



Use a Supabase Edge Function.



Flow:



```text

Kiosk Add Activity

&#x20; ↓

Insert app\_events row with sync\_status = pending

&#x20; ↓

Supabase Edge Function creates Google Calendar event

&#x20; ↓

Store google\_event\_id

&#x20; ↓

Update sync\_status = synced

&#x20; ↓

Update events\_cache

&#x20; ↓

Realtime updates kiosk and phones

```



If sync fails:



```text

Keep the local app event

Set sync\_status = failed

Show visible retry option

```



\---



\## 8. Kiosk On-Screen Keyboard



In kiosk mode, implement an app-level virtual keyboard.



Do not rely only on the iPad system keyboard.



When editing any text field on the kiosk, the keyboard should be displayed inside the app UI.



This applies to:



```text

Add Activity title

Activity notes

Grocery item name

Project name

Project task title

Project task notes

Pet care notes

Search fields

Admin/profile fields

```



\### Keyboard behavior



When a text field receives focus:



```text

Open the on-screen keyboard automatically

```



The user must also have a visible manual control:



```text

⌨️ Show Keyboard

⌨️ Hide Keyboard

```



Keyboard can be hidden when:



```text

User taps Hide Keyboard

User taps Done

User taps outside the form if safe

```



Keyboard can be shown again when:



```text

User taps Show Keyboard

User taps back into an input field

```



Important UX rules:



```text

The keyboard must not permanently cover the active input.

Forms should resize or scroll above the keyboard.

The active text field should remain visible.

Keyboard state should be screen/form-specific.

```



Recommended implementation:



```text

Use react-simple-keyboard or a custom tablet-friendly keyboard component.

Use native keyboards on mobile phones.

Use the in-app virtual keyboard only in kiosk mode.

```



Keyboard should include:



```text

Done

Cancel

Backspace

Space

Clear

Numbers/symbols toggle

Show/hide toggle

```



\---



\## 9. Mobile Experience



The mobile experience is optimized for action, not broad display.



Mobile should show:



```text

Active profile

Today’s personal schedule

Quick pet care actions

Grocery shortcut

Special projects shortcut

Add activity shortcut

```



Mobile users should be able to:



```text

Add/edit personal activities

Add family activities

Add groceries

Log pet care

Create project tasks

Schedule project tasks

Mark project tasks complete

```



Phones can use the native OS keyboard.



\---



\## 10. Permissions Model



Use this simple role model:



```text

admin

family\_member

kiosk

pet\_profile

```



\### Admin



Can:



```text

Manage household settings

Manage profiles

Upload/edit avatars

Configure calendar mappings

Configure pet tasks

Configure kiosk settings

Run manual calendar sync

```



\### Family member



Can:



```text

View schedules

Add/edit own activities

Add family activities

Add groceries

Log pet care

Create/update project tasks

Schedule project tasks

```



\### Kiosk session



Can:



```text

View all schedules

View all projects

View grocery list

Add quick activities if enabled

Add groceries

Log pet care

Add/update project tasks if enabled

```



For calendar write-back or destructive actions, kiosk may require:



```text

profile selection

household PIN

admin PIN

```



\### Pet profile



The pet profile:



```text

Has a calendar column

Has care tasks

Has logs

Has avatar

Does not log in

```



\---



\## 11. Google Calendar Strategy



Use a \*\*Family Google Account\*\* or service-side Google auth strategy.



Recommended setup:



```text

Family member calendars shared with Family Google Account

Pet calendar created or shared with Family Google Account

Family calendar accessible by Family Google Account

```



Example:



```text

Oren calendar shared with Family Google Account

Orit calendar shared with Family Google Account

Nitzan calendar shared with Family Google Account

Luna calendar created/shared with Family Google Account

Family calendar accessible by Family Google Account

```



\### Read sync



Use a Supabase Edge Function:



```text

sync-google-calendars

```



Responsibilities:



```text

Load enabled calendars from Supabase

Call Google Calendar API

Pull events for today minus 1 day through 14 days ahead

Upsert into events\_cache

Handle cancelled/deleted events

Store sync status and errors

```



Scheduled sync:



```text

Every 10–15 minutes

```



Admin manual sync:



```text

Sync Now button

```



\### Write sync



Use a Supabase Edge Function:



```text

create-google-calendar-event

```



Responsibilities:



```text

Receive app\_event\_id

Validate permissions

Find destination calendar

Create Google Calendar event

Store google\_event\_id

Update sync\_status

Insert/update events\_cache

Return result to frontend

```



Later, support:



```text

edit-google-calendar-event

delete-google-calendar-event

resync-google-calendar-event

```



\---



\## 12. Calendar Data Model



Use two concepts:



```text

app\_events = events created by family-sync

events\_cache = display cache of Google Calendar events

```



\### calendars table



```text

id

household\_id

profile\_id

google\_calendar\_id

display\_name

calendar\_type: family | individual | pet | project

color

can\_read

can\_write

is\_enabled

created\_at

updated\_at

```



\### events\_cache table



```text

id

household\_id

profile\_id

calendar\_id

google\_event\_id

title

description

location

start\_time

end\_time

timezone

is\_all\_day

status

source\_updated\_at

created\_at

updated\_at

```



Unique constraint:



```text

household\_id + calendar\_id + google\_event\_id

```



\### app\_events table



```text

id

household\_id

title

description

location

activity\_type: family | individual | pet | project

assigned\_profile\_ids

target\_calendar\_id

start\_time

end\_time

timezone

created\_by\_profile\_id

source: kiosk | mobile | project | admin

sync\_status: draft | pending | synced | failed

google\_event\_id

last\_sync\_error

created\_at

updated\_at

deleted\_at

```



App-created events should keep a link to the Google event ID.



This is necessary for later edits, deletes, and sync conflict handling.



\---



\## 13. Pet Care and Medication Tracking



Pet care is not just calendar data.



It is household state.



Default pet profile name is Luna, but all UI should use the configured pet profile display name.



Support:



```text

Daily pill

Walks

Food

Notes

Vet-related notes

```



\### Core requirement



Prevent double-pill logging.



This must be enforced at the database level, not only in the frontend.



\### pet\_tasks table



```text

id

household\_id

pet\_profile\_id

name

task\_type: medication | food | walk | note | other

frequency: daily\_once | daily\_multiple | as\_needed

reset\_time

is\_active

created\_at

updated\_at

```



Seed pet tasks:



```text

Daily Pill

Morning Food

Evening Food

Walk

```



\### pet\_task\_logs table



```text

id

household\_id

pet\_task\_id

performed\_by\_profile\_id

performed\_at

household\_date

note

undone\_at

undone\_by\_profile\_id

created\_at

```



For once-daily medication, enforce a partial unique index:



```text

pet\_task\_id + household\_date

where undone\_at is null

```



This prevents duplicate daily pill logs.



\### Daily Pill UI



If logged today:



```text

{Pet Name} Daily Pill ✓

given by {Profile Name} · {time}

```



Example:



```text

Luna Daily Pill ✓

given by Oren · 7:12 AM

```



If not logged today:



```text

{Pet Name} Daily Pill !

not given yet today

```



When logging pill:



```text

Show confirmation modal

Insert pet\_task\_logs row

If unique constraint conflict, show who already logged it and when

Update all clients through Realtime

```



Do not delete old logs at midnight.



Daily state should be computed from logs using household timezone.



Default timezone:



```text

America/Chicago

```



\---



\## 14. Grocery List



Use Supabase for grocery list state.



Do not use Google Keep.



Grocery list must update in realtime across kiosk and phones.



Features:



```text

Add item

Edit item

Mark purchased

Unmark purchased

Delete item

Show who added item

Show who checked item

Show purchased today

```



\### grocery\_items table



```text

id

household\_id

item\_name

quantity

category

notes

status: open | purchased | deleted

added\_by\_profile\_id

checked\_by\_profile\_id

created\_at

updated\_at

checked\_at

deleted\_at

```



\### Duplicate handling



When adding an item:



```text

Trim whitespace

Compare case-insensitively

If similar open item exists, ask:

“This item is already on the list. Add anyway?”

```



\### Kiosk grocery tab



The kiosk Grocery tab should show:



```text

Open items

Purchased today

Large checkboxes

Readable compact text for iPad 9.7-inch landscape

Quick add input

Optional profile selector

```



\---



\## 15. Special Projects



Special Projects are for planning multi-step family efforts.



Example:



```text

Brother Visit

```



Tasks may include:



```text

Clean pantry

Clean fridge

Clean garage

Schedule house cleaner

Prepare guest room

Buy guest snacks

Organize pantry

```



Special Projects should support:



```text

Create project

Edit project

Archive project

Create task

Assign task to family member

Add due date

Add scheduled date/time

Mark complete

Link task to grocery items

Place task on calendar

Track progress

```



\### projects table



```text

id

household\_id

name

description

owner\_profile\_id

start\_date

target\_date

status: active | completed | archived

created\_by\_profile\_id

created\_at

updated\_at

archived\_at

```



\### project\_tasks table



```text

id

household\_id

project\_id

title

description

assigned\_to\_profile\_id

status: todo | scheduled | in\_progress | done | cancelled

due\_date

scheduled\_start

scheduled\_end

target\_calendar\_id

calendar\_visibility: none | app\_only | sync\_to\_google

linked\_app\_event\_id

linked\_google\_event\_id

created\_by\_profile\_id

completed\_by\_profile\_id

completed\_at

created\_at

updated\_at

deleted\_at

```



\### Project-to-calendar behavior



For MVP, project tasks must at least appear inside the app Schedule Viewer.



If `calendar\_visibility = app\_only`:



```text

Show task on app schedule

Do not write to Google Calendar

```



If `calendar\_visibility = sync\_to\_google`:



```text

Create app\_event

Sync to selected Google Calendar

Show in events\_cache

```



Examples:



```text

Clean pantry

Assigned to configured family member

Saturday 07/04

10:00–11:30 AM

Sync to assigned person’s calendar or Family calendar



Garage prep

Assigned to configured family member

Saturday 07/04

11:00–12:30 PM

Sync to assigned person’s calendar or Family calendar



Schedule house cleaner

Assigned to configured family member

Due Sunday 07/05

No scheduled time yet

```



\---



\## 16. Realtime Requirements



Use Supabase Realtime for:



```text

pet\_task\_logs

grocery\_items

projects

project\_tasks

app\_events

events\_cache

```



When data changes:



```text

Update UI without full page refresh

Recompute Daily Pill strip

Update grocery counts

Update project progress

Update calendar blocks

```



Example:



```text

Family member logs pet pill on phone

&#x20; ↓

Supabase insert into pet\_task\_logs

&#x20; ↓

Realtime event

&#x20; ↓

Kiosk pill strip updates immediately

```



Example:



```text

Family member adds Milk to grocery list

&#x20; ↓

Supabase insert into grocery\_items

&#x20; ↓

Realtime event

&#x20; ↓

Kiosk Grocery tab updates immediately

```



\---



\## 17. Offline-First Behavior



The app should tolerate temporary Wi-Fi drops.



Use:



```text

Service worker for app shell caching

IndexedDB for offline queue

Supabase for server state

```



When offline:



```text

Show visible Offline / Changes Pending indicator

Allow safe queued actions

Store actions locally

Replay when back online

```



Queued offline actions should support:



```text

Add grocery item

Mark grocery item purchased

Log pet task

Add project task

Add app activity

```



If replay creates a conflict, handle gracefully.



Example conflict:



```text

Offline kiosk queues “Log Daily Pill”

Someone already logged Daily Pill from phone

Kiosk reconnects

Replay fails due to unique constraint

Show:

“Daily pill was already logged by {Profile Name} at {time}.”

```



\---



\## 18. Supabase Schema Overview



Create these core tables:



```text

households

profiles

user\_profiles

calendars

events\_cache

app\_events

pet\_tasks

pet\_task\_logs

grocery\_items

projects

project\_tasks

offline\_mutation\_log

```



\### households



```text

id

name

timezone default America/Chicago

created\_at

updated\_at

```



\### profiles



```text

id

household\_id

display\_name

profile\_type: family\_member | pet

avatar\_url

avatar\_fallback\_type: image | emoji | initials

avatar\_emoji

initials

color

sort\_order

is\_admin

can\_log\_pet\_care

is\_active

created\_at

updated\_at

```



\### user\_profiles



```text

user\_id

profile\_id

role: admin | family\_member | kiosk

created\_at

```



Primary key:



```text

user\_id + profile\_id

```



\### offline\_mutation\_log



```text

id

household\_id

profile\_id

mutation\_type

payload

status: queued | processed | failed | conflict

error\_message

created\_at

processed\_at

```



\---



\## 19. Row Level Security



Enable Supabase RLS on all household tables.



Basic rule:



```text

Users can only access data for their own household.

```



Kiosk session can access the household it belongs to.



Admin users can manage setup/configuration.



Family members can create/edit normal household content.



Do not make the kiosk an unrestricted admin by default.



\---



\## 20. Admin Setup



Create `/admin` with setup and configuration.



Admin screens:



```text

Household settings

Profile management

Avatar upload

Calendar mapping

Pet task setup

Google Calendar connection

Kiosk settings

Manual sync

Sync logs/errors

```



\### First-run setup wizard



If no household exists, show wizard:



```text

Step 1: Create household

Step 2: Create profiles:

&#x20; - Family Member 1

&#x20; - Family Member 2

&#x20; - Family Member 3

&#x20; - Luna/Pet

Step 3: Rename profiles

Step 4: Upload avatars or choose emoji fallback

Step 5: Map calendars

Step 6: Configure pet tasks

Step 7: Configure kiosk

Step 8: Open kiosk route

```



Important:



```text

Profile names must be editable.

Calendar column labels must come from profiles.display\_name.

Do not hardcode Mom/Dad/Son in UI, database seeds, or logic.

```



\---



\## 21. PWA Requirements



The app must be installable as a PWA.



Requirements:



```text

manifest.json

service worker

offline shell

app icons

fullscreen-friendly display mode

iPad 9.7-inch landscape support

mobile portrait support

```



Recommended PWA display mode:



```text

standalone

```



Kiosk should work well in Safari or browser full-screen/home-screen mode on iPad.



Recommended manifest values:



```json

{

&#x20; "name": "family-sync",

&#x20; "short\_name": "family-sync",

&#x20; "display": "standalone",

&#x20; "orientation": "landscape-primary"

}

```



\---



\## 22. Hosting and Accounts



Recommended accounts/services:



```text

GitHub

Vercel

Supabase

Google Cloud Console / Google Calendar API

```



Recommended deployment:



```text

Vercel hosts frontend PWA

Supabase hosts backend/database/realtime/storage/functions

Google Calendar API handles calendar sync

```



Environment variables:



```text

VITE\_SUPABASE\_URL

VITE\_SUPABASE\_ANON\_KEY

SUPABASE\_SERVICE\_ROLE\_KEY

GOOGLE\_CLIENT\_ID

GOOGLE\_CLIENT\_SECRET

GOOGLE\_REFRESH\_TOKEN or secure OAuth token storage

GOOGLE\_REDIRECT\_URI

```



Never expose service role keys or Google refresh tokens to frontend code.



\---



\## 23. UX Requirements



\### General



Use:



```text

Large touch targets

Clear labels

High contrast

Fast response

Optimistic UI where safe

Visible sync/error states

Configurable profile names everywhere

```



\### Kiosk



```text

iPad 9.7-inch landscape first

Dark theme

Compact readable fonts

Compact icon tabs

Four-column parallel calendar

Thin Daily Pill strip

Add Activity button

On-screen keyboard

Show/hide keyboard toggle

Details on tap

```



\### Mobile



```text

Single column

Native keyboard

Fast logging buttons

Profile selector

Personal schedule first

```



\---



\## 24. Error Handling



Handle:



```text

Google Calendar sync failure

Google Calendar write failure

Supabase connection failure

Offline queue conflict

Duplicate daily pill log

Duplicate grocery item

Missing calendar mapping

Expired Google token

Kiosk session expired

```



Show human-readable errors.



Examples:



```text

“Could not sync this activity to Google Calendar. It was saved in the app and can be retried.”



“Daily pill was already logged by {Profile Name} at {time}.”



“This profile does not have a calendar mapped yet.”

```



\---



\## 25. MVP Non-Goals



Do not build these in MVP:



```text

Native iOS app

Native Android app

Google Keep integration

Complex parental controls

School portal integration

Meal planning

Allowance/chore payment system

Voice assistant integration

Advanced recurring medication schedules

Multi-household support in UI

Complex calendar conflict resolution

```



The schema can be future-ready, but keep MVP focused.



\---



\## 26. Acceptance Criteria



The MVP is complete when:



```text

1\. The app is named family-sync.

2\. The app runs as a PWA.

3\. The frontend is deployable to Vercel.

4\. Supabase schema is created with RLS.

5\. The app supports configurable family member profiles and one default pet profile named Luna.

6\. Profile names can be edited in Settings/Admin.

7\. The kiosk displays configured profile names instead of hardcoded Mom/Dad/Son labels.

8\. Each profile supports uploaded avatar or fallback.

9\. Kiosk route opens in landscape layout optimized for a 9.7-inch iPad.

10\. Kiosk has three compact icon tabs: Schedule, Projects, Grocery.

11\. Schedule tab is default.

12\. Schedule tab shows the configured family member profiles and pet profile in parallel columns.

13\. The four-column schedule does not collapse into a sequential list on iPad landscape.

14\. Daily Pill appears as a thin strip above the calendar.

15\. Daily Pill strip uses the configured pet name.

16\. Daily Pill strip shows check mark and “given by \[profile name] · \[time]” when logged.

17\. Daily Pill cannot be double-logged.

18\. Grocery list supports add/edit/check/delete.

19\. Grocery updates sync realtime across kiosk and phones.

20\. Special projects can be created.

21\. Project tasks can be assigned to configurable family members.

22\. Project tasks can be scheduled.

23\. Scheduled project tasks appear in the app calendar.

24\. Kiosk can add a family activity.

25\. Kiosk can add an individual activity.

26\. Kiosk can add a pet activity.

27\. App-created activities sync to the relevant Google Calendar.

28\. Google Calendar events sync into events\_cache.

29\. Kiosk and mobile update through Supabase Realtime.

30\. Kiosk text fields open an in-app virtual keyboard.

31\. Kiosk includes manual Show/Hide Keyboard control.

32\. Offline state is visible.

33\. Safe offline actions queue and replay.

34\. Admin can configure profiles and calendars.

35\. No Google tokens or service role keys are exposed in frontend code.

```



\---



\## 27. Recommended Build Order



Build in this order:



```text

1\. Create React/Vite/TypeScript/Tailwind project named family-sync.

2\. Set up Supabase client.

3\. Create database schema.

4\. Enable RLS.

5\. Seed household and default configurable profiles.

6\. Build /kiosk iPad landscape shell.

7\. Build compact icon tabs.

8\. Build Schedule Viewer four-column parallel calendar layout.

9\. Make profile names dynamic from profiles.display\_name.

10\. Add compact iPad event cards with details-on-tap.

11\. Add Daily Pill thin strip using configured pet name.

12\. Build profile avatar upload using Supabase Storage.

13\. Build grocery CRUD.

14\. Add grocery realtime subscriptions.

15\. Build pet task logging.

16\. Add database duplicate prevention for daily pill.

17\. Add pet realtime subscriptions.

18\. Build Special Projects tables and UI.

19\. Add project task scheduling.

20\. Build app\_events table and Add Activity form.

21\. Build Google Calendar read sync Edge Function.

22\. Build Google Calendar write Edge Function.

23\. Add admin calendar mapping.

24\. Add manual Sync Now.

25\. Add scheduled sync job.

26\. Add kiosk virtual keyboard.

27\. Add Show/Hide Keyboard control.

28\. Add offline queue using IndexedDB.

29\. Polish mobile views.

30\. Add error states and empty states.

31\. Test specifically on iPad 9.7-inch landscape viewport.

32\. Deploy frontend to Vercel.

```



\---



\## 28. Important Implementation Notes



Use the latest mockups as visual guidance, but update them mentally for the smaller iPad kiosk:



```text

iPad 9.7-inch landscape kiosk

Four parallel calendar columns

Configurable profile names

Compact icon tabs

Thin Daily Pill strip

Compact event cards

Details on tap

Add Activity modal

Special Projects tab

Grocery tab

Avatar upload admin concept

```



Do not implement the kiosk as a normal mobile-responsive dashboard that collapses the four calendars.



Do not hardcode Mom, Dad, or Son.



The kiosk must preserve the core \*\*family-sync\*\* command-center feeling:



```text

shared display

parallel schedule awareness

pet state always visible

quick household input

real-time shared updates

```




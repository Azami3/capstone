# ARCHIVE-PIO Entity Relationship Diagram (ERD)

## Core Relationships (Text Diagram)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           USER & AUTHENTICATION                             │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────┐
    │    Role     │
    ├─────────────┤
    │ role_id (PK)│
    │ role_name   │──┐ (citizen, staff, admin, superadmin)
    └─────────────┘  │
                     │ 1
                     │
                     │ Many
    ┌─────────────────────────────────┐
    │          User                    │
    ├─────────────────────────────────┤
    │ id (PK)                         │
    │ username (unique)               │
    │ email                           │
    │ name                            │
    │ role_id (FK) ─────────────────┤
    │ created_at                      │
    │ is_superuser                    │
    │ is_staff                        │
    └─────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                        CORE REQUEST WORKFLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────────┐
    │    Requester     │
    ├──────────────────┤
    │ requester_id (PK)│
    │ agency_name      │
    │ contact_person   │
    │ contact_number   │
    │ email (unique)   │────┐ [Used for access control - Citizens see own]
    │ address          │    │
    │ barangay (57)    │    │
    │ latitude         │    │
    │ longitude        │    │ (Auto-geocoded via Nominatim)
    │ created_at       │    │
    └──────────────────┘    │
                           │
                           │ 1
                           │
                           │ Many
                           │
                 ┌─────────────────────────────┐
                 │      Request                │
                 ├─────────────────────────────┤
                 │ request_id (PK)             │
                 │ requester_id (FK) ────────┤
                 │ status_id (FK) ┐           │
                 │ request_type ┌─┤ (9 types) │
                 │ details      │ │           │
                 │ submitted_at │ │           │
                 │ updated_at   │ │           │
                 │ result_link  │ │           │
                 └─────────────────────────────┘
                  │    │    │    │
        ┌─────────┘    │    │    └──────────────┐
        │              │    │                   │
        │ 1            │ 1  │ 1                 │ 1
        │ Many         │ Many Many            │ Many
        │              │    │                   │
    ┌───────────────┐  │  ┌──────────┐  ┌─────────────────┐
    │   Approval    │  │  │  Event   │  │   Publication   │
    ├───────────────┤  │  ├──────────┤  ├─────────────────┤
    │ approval_id   │  │  │ event_id │  │ publication_id  │
    │ request_id───┤  │  │ request_id┤  │ request_id ────┤
    │ approved_by   │  │  │ event_type_id  │ platform_id    │
    │ approval_status   │  │ event_title│  │ published_by   │
    │ remarks       │  │  │ event_date│  │ post_link      │
    │ approved_at   │  │  │ time_start│  │ published_at   │
    └───────────────┘  │  │ time_end  │  └─────────────────┘
                       │  └──────────┘
                       │
                       │ (Many) Attachment
                       │  ┌──────────────────┐
                       └─┤ attachment_id    │
                          │ request_id ────┤
                          │ file_name       │
                          │ file_path       │
                          │ uploaded_by     │
                          │ uploaded_at     │
                          └──────────────────┘

    ┌──────────────────┐
    │     Status       │
    ├──────────────────┤
    │ status_id (PK)   │
    │ status_name      │ (pending, approved, rejected)
    └──────────────────┘

    ┌──────────────────┐
    │   EventType      │
    ├──────────────────┤
    │ event_type_id(PK)│
    │ event_type_name  │
    └──────────────────┘

    ┌──────────────────┐
    │   Platform       │
    ├──────────────────┤
    │ platform_id (PK) │
    │ platform_name    │
    └──────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                         CONTENT MANAGEMENT                                  │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌────────────────────────┐
    │   Announcement         │
    ├────────────────────────┤
    │ announcement_id (PK)   │
    │ title                  │
    │ body                   │
    │ category               │
    │ department             │
    │ pinned (ordering)      │
    │ created_at (ordered)   │
    └────────────────────────┘
             │ 1
             │
             │ Many
             │
    ┌────────────────────────────────┐
    │ AnnouncementAttachment         │
    ├────────────────────────────────┤
    │ attachment_id (PK)             │
    │ announcement_id (FK, CASCADE)  │
    │ file                           │
    │ name                           │
    └────────────────────────────────┘

    ┌────────────────────────┐
    │    FileType            │
    ├────────────────────────┤
    │ file_type_id (PK)      │
    │ file_type_name         │
    └────────────────────────┘
             │ 1
             │
             │ Many
             │
    ┌────────────────────────────────┐
    │   MediaFile                    │
    ├────────────────────────────────┤
    │ file_id (PK)                   │
    │ request_id (FK, CASCADE)       │
    │ file_type_id (FK)              │
    │ file_name                      │
    │ file_path                      │
    │ file_size (bytes)              │
    │ category (media/document)      │
    │ description                    │
    │ uploaded_at                    │
    └────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                     AUDIT & NOTIFICATIONS                                   │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────────────┐
    │   ActivityLog        │
    ├──────────────────────┤
    │ log_id (PK)          │
    │ user_id (FK)         │
    │ action               │
    │ description          │
    │ created_at (ordered) │
    └──────────────────────┘

    ┌──────────────────────────────┐
    │   Notification               │
    ├──────────────────────────────┤
    │ notification_id (PK)         │
    │ user_id (FK, CASCADE)        │
    │ notification_type            │
    │ message                      │
    │ is_read (default: False)     │
    │ email_sent (tracking)        │
    │ created_at (ordered)         │
    └──────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                   RELATED MODELS (Not Primary Flow)                         │
└─────────────────────────────────────────────────────────────────────────────┘

    ┌────────────────────────┐
    │   ProcessingLog        │
    ├────────────────────────┤
    │ processing_log_id (PK) │
    │ request_id (FK)        │
    │ [Additional fields]    │
    └────────────────────────┘

    ┌────────────────────────┐
    │   AccidentReport       │
    ├────────────────────────┤
    │ [From dashboard app]   │
    │ [For tracking accidents│
    │ │ from requests]       │
    └────────────────────────┘

    ┌────────────────────────┐
    │   DisasterReport       │
    ├────────────────────────┤
    │ [From dashboard app]   │
    │ [For tracking disasters│
    │ │ from requests]       │
    └────────────────────────┘
```

---

## Relationship Summary Table

| Source | Type | Target | Cascade? | Notes |
|--------|------|--------|----------|-------|
| User | FK | Role | - | Many-to-one, null/blank allowed |
| Request | FK | Requester | CASCADE | Required, many requests per requester |
| Request | FK | Status | SET_NULL | Optional |
| Approval | FK | Request | CASCADE | Many approvals per request |
| Approval | FK | User | SET_NULL | Staff/admin who approved |
| Event | FK | Request | CASCADE | Event related to request |
| Event | FK | EventType | SET_NULL | Optional event type |
| Attachment | FK | Request | CASCADE | Files attached to request |
| Attachment | FK | User | SET_NULL | Who uploaded |
| Publication | FK | Request | CASCADE | Publishing to platforms |
| Publication | FK | Platform | SET_NULL | Platform used |
| Publication | FK | User | SET_NULL | Who published |
| MediaFile | FK | Request | CASCADE | Media from request |
| MediaFile | FK | FileType | SET_NULL | File categorization |
| Announcement | ← | AnnouncementAttachment | CASCADE | Files with announcement |
| ActivityLog | FK | User | SET_NULL | Action by user |
| Notification | FK | User | CASCADE | Notification to user |

---

## Data Flow (Request Submission → Approval → Publication)

```
1. SUBMISSION
   User visits /request/social-media
   ↓
   Fills 3-step form (Info → Details → Files)
   ↓
   Frontend: POST /api/requesters/     (or updates existing)
   ↓
   Frontend: POST /api/requests/       (with FormData + files)
   └─ Creates: Requester (if new), Request (status=pending), Attachment(s)
   ↓
   Backend: log_action(user, 'CREATE REQUEST', ...)
   Backend: send_notification(user, 'request_submitted')
   ↓
   Frontend: Success message, redirect to /

2. REVIEW (Admin Dashboard)
   Admin logs in /admin/login
   ↓
   Redirected to /admin/dashboard
   ↓
   Frontend: GET /api/requests/?status=pending
   Frontend: GET /api/dashboard/stats/
   ↓
   Admin sees request in table/map
   ↓
   Admin clicks request → RequestDetailModal
   ├─ PUT /api/requests/{id}/ with status change
   ├─ POST /api/approvals/ with approval_status
   └─ Backend: log_action(), send_notification(requester)

3. PUBLICATION (If Approved)
   Admin selects platform (Facebook, Instagram, etc.)
   ↓
   Frontend: POST /api/publications/ with platform_id
   ↓
   Backend creates Publication record
   ↓
   Backend: log_action(), send_notification()

4. ARCHIVED
   Frontend: GET /api/media/ or /api/announcements/
   Citizens view published content
```

---

## Access Control by Role

| Resource | Anonymous | Citizen | Staff/Admin | Superuser |
|----------|-----------|---------|-------------|-----------|
| POST /requesters/ | ✓ | ✓ | ✓ | ✓ |
| POST /requests/ | ✓ | ✓ | ✓ | ✓ |
| GET /requests/ | ✗ | ✓ (own) | ✓ (all) | ✓ |
| PUT /requests/ | ✗ | ✗ (owner) | ✓ | ✓ |
| GET /announcements/ | ✓ | ✓ | ✓ | ✓ |
| POST /announcements/ | ✗ | ✗ | ✓ | ✓ |
| GET /logs/ | ✗ | ✗ | ✓ | ✓ |
| GET /notifications/ | ✗ | ✓ (own) | ✓ (all) | ✓ |
| GET /dashboard/stats/ | ✗ | ✗ | ✓ | ✓ |

---

## Database Migrations History

Located in `{app}/migrations/0001_initial.py`, `0002_*.py`, etc.

Example from announcements:
- 0001_initial.py → Creates Announcement, AnnouncementAttachment
- 0002_announcement_department.py → Adds department field

---

## Indexing Strategy

**Indexed fields** (for query performance):
- Request.request_id (PK)
- Request.submitted_at (date range queries)
- Request.details (full-text search)
- ActivityLog.created_at (dashboard queries)
- Notification.created_at (ordering)
- Announcement.created_at (ordering by pinned+date)

**Foreign keys** are auto-indexed in Django.

---

## Cascade & Delete Behavior

```
If Requester deleted:
  └─ All requests deleted
     └─ All approvals, attachments, events, publications deleted

If Request deleted:
  └─ All approvals, attachments, events, publications deleted
  └─ Notification may reference it (SET_NULL)

If User deleted:
  └─ ActivityLog entries → user_id = NULL
  └─ Notification entries → deleted with user (CASCADE)

If Announcement deleted:
  └─ All AnnouncementAttachments deleted

If Status deleted:
  └─ Requests referencing it → status_id = NULL

If EventType, FileType, or Platform deleted:
  └─ Related objects → foreign key = NULL (SET_NULL)
```

---

## Query Patterns

### Get all requests for a citizen
```python
Request.objects.filter(requester__email=user.email)
```

### Get pending requests by month
```python
Request.objects.filter(
    status__status_name='pending'
).annotate(
    month=TruncMonth('submitted_at')
).values('month').annotate(
    count=Count('request_id')
).order_by('month')
```

### Get requests with attachments
```python
Request.objects.filter(
    attachments__isnull=False
).distinct()
```

### Get activity logs for a user
```python
ActivityLog.objects.filter(user=user).order_by('-created_at')
```

### Get unread notifications
```python
Notification.objects.filter(user=user, is_read=False).order_by('-created_at')
```

### Get geo data for map
```python
Request.objects.filter(
    requester__latitude__isnull=False,
    requester__longitude__isnull=False
).values('request_id', 'latitude', 'longitude', 'request_type')
```

---

## Notes on Specific Fields

### Requester.barangay
- **57 choices**: All barangays in Gumaca, Quezon
- **Coordinates**: Hardcoded for fallback (Nominatim timeout recovery)
- **Auto-geocoding**: Runs on `requester.save()`
- **Timeout**: 5 seconds; falls back to hardcoded if API slow

### Request.request_type
- **9 types**: social_media, image_editing, printed_media, photo_coverage, video_coverage, video_editing, radio_program, live_streaming, citizen_complaint
- **Frontend mapping**: Each has dedicated request form (1-8, 11)

### Attachment.file_path
- **Upload pattern**: `attachments/%Y/%m/` (by date)
- **Served**: Via `/media/` URL after upload

### Notification.notification_type
- **Types**: request_submitted, request_approved, request_rejected, request_updated, general
- **Email sent**: Tracked in `email_sent` boolean

### ActivityLog.action
- **Examples**: CREATE REQUEST, UPDATE REQUESTER, DELETE REQUEST, CREATE ANNOUNCEMENT

---

## Foreign Key Naming Convention

All foreign keys follow pattern: `{model_name}_id`

Examples:
- `requester_id` (FK to Requester)
- `status_id` (FK to Status)
- `user_id` (FK to User)
- `request_id` (FK to Request)
- `platform_id` (FK to Platform)

---

## Uniqueness Constraints

| Field | Unique? | Notes |
|-------|---------|-------|
| User.username | Yes | Django built-in |
| User.email | Unique together with role? | Check settings |
| Requester.email | No | Multiple requesters per email possible |
| Role.role_name | No | Multiple instances of same role |
| Status.status_name | No | Multiple status records allowed |

---

For detailed queries and ORM operations, refer to `ARCHITECTURE_GUIDE.md` section on "Query Patterns".

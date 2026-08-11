# ARCHIVE-PIO Developer Quick Reference

**Purpose**: Public Information Office (PIO) Archive - Media Request Management System  
**Tech**: Django REST + React (Vite)  
**Location**: Gumaca, Quezon, Philippines

---

## Quick Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React + Vite)                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │  Home Page   │  │  Services    │  │ Announcements│           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Request Forms (Social Media, Video, Photo, etc.)       │   │
│  │  - Multi-step: Info → Details → Attachments            │   │
│  │  - Validates, files upload to backend                  │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Admin Dashboard (JWT Protected)                        │   │
│  │  - Leaflet map visualization with heatmap              │   │
│  │  - Request tracking & filtering                        │   │
│  │  - Announcement CRUD, Audit logs                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  api.js (Axios instance)                                        │
│  - BaseURL: http://localhost:8000/api                          │
│  - JWT token management & auto-refresh                         │
│  - Error handling & interceptors                               │
└──────────────────────────────────────────────────────────────────┘
                            ▲
                            │ HTTP/REST
                            │
┌──────────────────────────────────────────────────────────────────┐
│                    BACKEND (Django + DRF)                        │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  API Layer (DefaultRouter + ViewSets)                  │    │
│  │                                                         │    │
│  │  /api/requests/           (RequestViewSet)            │    │
│  │  /api/requesters/         (RequesterViewSet)          │    │
│  │  /api/announcements/      (AnnouncementViewSet)       │    │
│  │  /api/notifications/      (NotificationViewSet)       │    │
│  │  /api/logs/               (ActivityLogViewSet)        │    │
│  │  /api/events/             (EventViewSet)              │    │
│  │  /api/media/              (MediaFileViewSet)          │    │
│  │  /api/dashboard/stats/    (DashboardStatsView)        │    │
│  └─────────────────────────────────────────────────────────┘    │
│                            ▲                                     │
│                            │ Serializers                         │
│                            │                                     │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Business Logic (Model Layer)                           │    │
│  │                                                         │    │
│  │  Requester ─→ Request ←─ Status                        │    │
│  │     ├─→ Geolocation (auto-geocoded)                   │    │
│  │     └─→ Barangay (57 locations in Gumaca)            │    │
│  │                                                         │    │
│  │  Request                                              │    │
│  │     ├─ 9 Request Types (social_media, video_etc)     │    │
│  │     ├─ Approval (pending/approved/rejected)          │    │
│  │     ├─ Attachment (file uploads)                     │    │
│  │     ├─ Event (scheduling)                            │    │
│  │     ├─ Publication (social media posting)            │    │
│  │     └─ ProcessingLog (workflow tracking)             │    │
│  │                                                         │    │
│  │  Announcement ←─ AnnouncementAttachment              │    │
│  │  MediaFile                                            │    │
│  │  ActivityLog (audit trail)                           │    │
│  │  Notification (user notifications + email)           │    │
│  │                                                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                            ▲                                     │
│                            │ ORM                                 │
│                            │                                     │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Database (SQLite dev / PostgreSQL prod)               │    │
│  │  - 12+ app tables                                       │    │
│  │  - User roles: citizen, staff, admin, superadmin      │    │
│  │  - Audit trail on all changes                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Utilities                                              │    │
│  │  - logs.utils.log_action()        [Audit logging]     │    │
│  │  - notifications.utils.send_notification()  [Email]   │    │
│  │  - users.permissions.*            [Access control]    │    │
│  │  - geopy.geocoders.Nominatim()    [Geolocation]      │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                   │
└──────────────────────────────────────────────────────────────────┘
```

---

## Core Data Model

```
USER SYSTEM
├─ Role (citizen, staff, admin, superadmin)
└─ User (extends Django User, has role + email + name)

REQUEST WORKFLOW (Core)
├─ Requester
│  ├─ Agency info, contact person
│  ├─ Email (used for access control)
│  ├─ Barangay + auto-geocoded coordinates
│  └─ Multiple requests per requester
│
├─ Request (9 types)
│  ├─ social_media
│  ├─ image_editing
│  ├─ printed_media
│  ├─ photo_coverage
│  ├─ video_coverage
│  ├─ video_editing
│  ├─ radio_program
│  ├─ live_streaming
│  └─ citizen_complaint
│
├─ Status (pending → approved/rejected)
│
├─ Approval (approval workflow)
│
├─ Attachment (files uploaded with request)
│
├─ Event (if request is event-related)
│
├─ Publication (publish to social media)
│
└─ ProcessingLog (workflow tracking)

CONTENT MANAGEMENT
├─ Announcement
│  ├─ Pinned (ordering priority)
│  ├─ Category (General, Event, Advisory, Emergency)
│  ├─ Department (Office of the Mayor default)
│  └─ AnnouncementAttachment
│
└─ MediaFile
   ├─ Category (media/document)
   ├─ Auto type detection (image/video/document)
   └─ Optional description

AUDIT & NOTIFICATIONS
├─ ActivityLog (who did what when)
└─ Notification (user notifications + email)
```

---

## API Patterns

### Public Endpoints (No Auth)
```
POST   /api/requesters/           Create citizen requester
POST   /api/requests/             Submit request
GET    /api/announcements/        Browse announcements
```

### Authenticated Endpoints (JWT)
```
GET    /api/requests/             List own requests (filtered)
GET    /api/notifications/        Get notifications
PUT    /api/requests/{id}/        Update own request (if citizen)
DELETE /api/requests/{id}/        Delete own request
```

### Staff/Admin Endpoints (Staff Role + JWT)
```
PUT    /api/requests/{id}/        Approve/reject request
POST   /api/announcements/        Create announcement
PUT    /api/announcements/{id}/   Edit announcement
GET    /api/logs/                 Audit logs
GET    /api/dashboard/stats/      Analytics
```

### Response Format
```json
{
  "request_id": 123,
  "requester": {
    "requester_id": 45,
    "agency_name": "Dept. of Health"
  },
  "request_type": "social_media",
  "status_display": "pending",
  "attachments": [],
  "created_at": "2026-06-21T10:30:00Z"
}
```

---

## Frontend Component Map

```
App (Router)
├─ Navbar (hidden on /admin/*)
│
├─ PUBLIC PAGES
│  ├─ Home /
│  ├─ About /about
│  ├─ Services /services
│  ├─ Announcements /announcements
│  ├─ MediaArchive /media
│  └─ Contact /contact
│
├─ REQUEST FORMS (All follow 3-step pattern)
│  ├─ /request/social-media → 1socialmedia.jsx
│  ├─ /request/image-layout → 2imagelayout.jsx
│  ├─ /request/printed-media → 3printedmedia.jsx
│  ├─ /request/photo-coverage → 4photocoverage.jsx
│  ├─ /request/video-coverage → 5videocoverage.jsx
│  ├─ /request/video-editing → 6videoediting.jsx
│  ├─ /request/radio-program → 7radioprogram.jsx
│  ├─ /request/streaming → 8streaming.jsx
│  └─ /request/complaint → 11complaint.jsx
│
├─ ADMIN PAGES (JWT Protected)
│  ├─ /admin/login → AdminLogin
│  ├─ /admin/dashboard → AdminDashboard (main hub)
│  │  ├─ Map visualization
│  │  ├─ Request tracking
│  │  └─ Analytics
│  ├─ /admin/announcements → AdminAnnouncement
│  ├─ /admin/audit-logs → AdminAuditLogs
│  └─ /admin/media → MediaArchive
│
└─ Footer
```

---

## Key Files to Modify for Common Tasks

### Adding a New Request Type
1. **Backend**:
   - Add to `REQUEST_TYPE_CHOICES` in `requests_app/models.py`
   - Create new form component in frontend (numbered)

2. **Frontend**:
   - Create new component in `src/components/Requests/N{type}.jsx`
   - Add to `App.jsx` routes
   - Update `Home.jsx` service cards

### Adding an Announcement Category
1. Modify `Announcement.category` field in `announcements/models.py`
2. Update admin form in frontend `AdminAnnouncement.jsx`

### Adding Audit Logging
```python
from logs.utils import log_action
log_action(request.user, 'ACTION_NAME', 'description')
```

### Sending Notifications
```python
from notifications.utils import send_notification
send_notification(user, 'message', 'notification_type')
```

### Permission Classes
```python
from users.permissions import IsStaffOrAdmin, IsOwnerOrStaff

# In viewset
permission_classes = [IsStaffOrAdmin]
```

---

## Environment Setup

### Backend (.env or settings)
```
SECRET_KEY=your-secret-key
DEBUG=True|False
DB_ENGINE=django.db.backends.postgresql|sqlite3
DB_NAME=archive_pio
DB_USER=postgres
DB_PASSWORD=***
DB_HOST=localhost
DB_PORT=5432
ALLOWED_HOSTS=localhost,127.0.0.1
```

### Frontend (.env.local)
```
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## Development Workflow

### First Time Setup
```bash
# Backend
cd archive-pio
python -m venv venv
source venv/Scripts/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver

# Frontend (new terminal)
cd archive-pio-frontend
npm install
npm run dev
```

### Common Commands

**Backend**:
```bash
python manage.py makemigrations          # Create migrations
python manage.py migrate                 # Apply migrations
python manage.py createsuperuser         # Create admin user
python manage.py shell                   # Django shell
python manage.py test                    # Run tests
```

**Frontend**:
```bash
npm run dev                               # Dev server
npm run build                             # Production build
npm run lint                              # ESLint
```

---

## Critical Gotchas & Notes

1. **Geolocation**: Requester model auto-geocodes on save (Nominatim timeout = 5s, falls back to hardcoded)
2. **File Uploads**: All use multipart/form-data; handle in frontend with `FormData`
3. **Permissions**: Citizens can only see their own requests via email filter
4. **JWT Tokens**: Stored in localStorage; auto-refresh on 401 (one-time per expiration)
5. **CORS**: Currently wildcard - restrict in production
6. **Announcements**: Ordered by pinned (true first), then date (newest)
7. **Database**: SQLite for dev, PostgreSQL for production
8. **Email**: Uses Django mail backend; requires SMTP config

---

## Testing the API

### Using cURL
```bash
# Login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"password"}'

# Get token
TOKEN="eyJ0eXAiOiJKV1QiLCJhbGc..."

# List requests
curl http://localhost:8000/api/requests/ \
  -H "Authorization: Bearer $TOKEN"
```

### Using Swagger UI
- Visit: `http://localhost:8000/api/docs/`
- Login with superuser credentials
- Try endpoints interactively

---

## Glossary

| Term | Meaning |
|------|---------|
| **Requester** | Citizen or agency submitting a request |
| **Request** | Formal submission (social media, video, etc.) |
| **Approval** | Review & decision (pending/approved/rejected) |
| **Attachment** | Files uploaded with request |
| **Publication** | Posted to social media platform |
| **ActivityLog** | Audit trail of all actions |
| **Notification** | Alert to user + optional email |
| **Barangay** | Local administrative division in Gumaca |

---

For full documentation, see `ARCHITECTURE_GUIDE.md` in project root.

# ARCHIVE-PIO Full-Stack Codebase Architecture Guide

**Project**: Public Information Office (PIO) Archive & Media Request Management System
**Location**: Gumaca, Quezon, Philippines
**Tech Stack**: Django REST Framework + React with Vite
**Date**: 2026

---

## 1. ARCHITECTURE OVERVIEW

### Backend Architecture (Django)
```
archive-pio/
├── config/              # Project-wide settings
├── users/               # Authentication & User management
├── requests_app/        # Core request/workflow engine
├── announcements/       # Public announcements & news
├── events/              # Event scheduling
├── media/               # Media archive storage
├── logs/                # Activity audit trails
├── notifications/       # User notifications & email
├── dashboard/           # Analytics & reporting
├── scripts/             # Utility scripts
└── media_files/         # Uploaded file storage
```

**Architecture Pattern**: Microservices-like app structure with shared settings in `config/`

### Frontend Architecture (React + Vite)
```
archive-pio-frontend/
├── src/
│   ├── components/      # React components
│   │   ├── Requests/    # Request form components (1-8, 11)
│   │   ├── Admin*/      # Admin dashboard components
│   │   └── *.jsx        # Page components
│   ├── services/        # API client layer
│   ├── assets/          # Static images
│   └── main.jsx         # React entry point
├── public/              # Static assets
├── vite.config.js       # Vite configuration
└── package.json         # Dependencies
```

**Architecture Pattern**: Component-based with centralized API service

---

## 2. KEY MODELS & RELATIONSHIPS

### User Management (`users/models.py`)
```
Role (1) ← (many) User (extends AbstractUser)
├── Fields: username, email, name, role, created_at
├── Role Types: citizen, staff, admin, superadmin
└── Custom Model: AUTH_USER_MODEL = 'users.User'
```

### Request Workflow Core (`requests_app/models.py`)
```
Requester (1) ─────────┬─────────────────────────────┐
                       ↓                             ↓
                   Request (1) ──────────────────── Status
                       │
                 ┌─────┼─────┬──────────────────┐
                 ↓     ↓     ↓                  ↓
            Approval Attachment Publication ProcessingLog
            
├── Requester: Agency contact info with geolocation (lat/lng)
│   └── Auto-geocoded via Nominatim; 57 barangay coordinates hardcoded
├── Request: 9 request types (social_media, video_coverage, citizen_complaint, etc.)
│   └── Statuses: pending, approved, rejected
├── Approval: Approval workflow (pending/approved/rejected)
├── Attachment: File uploads for requests (multipart/form-data)
├── Publication: Publishing to social media platforms
└── ProcessingLog: Workflow tracking
```

### Announcements Module (`announcements/models.py`)
```
Announcement (1) ──────────(many)────── AnnouncementAttachment
├── Fields: title, body, category, department, pinned, created_at
├── Ordering: by pinned (true first), then by date (newest first)
└── Related: attachments (CASCADE)
```

### Media Archive (`media/models.py`)
```
MediaFile (many) ──── (1) ────── Request
├── Categories: media, document
├── Auto file-type detection: image, video, document, other
├── File size tracking (bytes)
└── Metadata: description, upload timestamp
```

### Events & Logs
```
Event (many) ──── (1) ──── Request ──── EventType
ActivityLog (many) ──── (1) ──── User   # Audit trail
Notification (many) ──── (1) ──── User  # User notifications
```

---

## 3. API ENDPOINTS & VIEWS PATTERN

### DRF ViewSets Pattern
All main entities use DRF's `ModelViewSet` with DefaultRouter:

**Routing Convention**:
```python
# All endpoints prefixed with /api/

router = DefaultRouter()
router.register('requesters', RequesterViewSet)
router.register('requests', RequestViewSet)
router.register('announcements', AnnouncementViewSet)
# etc.
```

**Endpoint Pattern** (standard REST):
- `GET /api/{resource}/` - List
- `POST /api/{resource}/` - Create
- `GET /api/{resource}/{id}/` - Retrieve
- `PUT /api/{resource}/{id}/` - Update
- `DELETE /api/{resource}/{id}/` - Destroy

### Permission Classes Pattern
```python
# Authentication
'DEFAULT_AUTHENTICATION_CLASSES': (
    'rest_framework_simplejwt.authentication.JWTAuthentication',
    'rest_framework.authentication.SessionAuthentication',
)

# Authorization
'DEFAULT_PERMISSION_CLASSES': (
    'rest_framework.permissions.IsAuthenticatedOrReadOnly',
)
```

### Custom Views & Actions
```python
# RequestViewSet: Dynamic authentication/permission handling
def get_authenticators(self):
    if getattr(self, 'action') == 'create':
        return []  # AllowAny for public submissions
    return super().get_authenticators()

# AnnouncementViewSet: Multi-file upload handling
@action(detail=True, methods=['post'])
def attachments(self, request, pk=None):
    # Handle multiple file uploads
    files = request.FILES.getlist('files')
```

### Key Endpoints
```
POST   /api/requesters/           # Public requester registration
POST   /api/requests/             # Public request submission
GET    /api/requests/             # List (filtered by query params)
GET    /api/announcements/        # Public announcements (read-only for citizens)
POST   /api/announcements/        # Create (staff only)
POST   /api/announcements/{id}/attachments/  # Add files
GET    /api/dashboard/stats/      # Analytics & dashboard data
POST   /api/auth/login/           # JWT authentication
POST   /api/auth/refresh/         # Token refresh
```

### Serializers Pattern
```python
# Base serializer fields
fields = '__all__'

# Custom fields (computed/nested)
- request_type_display (choice field display)
- requester_name (nested via get_)
- status_display (foreign key field)
- attachments (nested serializer)
- file_url (computed absolute URL)

# SerializerMethodField for computed data
requester_name = serializers.SerializerMethodField(read_only=True)
def get_requester_name(self, obj):
    return obj.requester.contact_person or obj.requester.agency_name
```

### File Upload Patterns
```python
# Dynamic upload paths
upload_to='media_files/%Y/%m/'                    # By date
upload_to='attachments/%Y/%m/'                    # By date
upload_to=announcement_attachment_path            # Custom function
```

---

## 4. REACT COMPONENT PATTERNS

### Component Structure
```
Component/
├── ComponentName.jsx       # Main component
└── ComponentName.css       # Scoped styles
```

### Form Request Components Pattern (`Requests/`)
Each request type (social media, video coverage, etc.) follows identical pattern:

```jsx
// 1. Multi-step form (3 steps)
const STEPS = ["Request Information", "Request Details", "Attachments"];

// 2. Centralized state management
const [state, setState] = useState({
  // Step 1: Personal info
  name, email, barangay, contactNumber, agency,
  // Step 2: Request details
  requestType, mediaType, dateOfEvent, timeStart, timeEnd, details,
  // Step 3: Files
  attachments: []
});

// 3. Conditional step rendering
switch(step) {
  case 1: return <StepInfo />;
  case 2: return <StepDetails />;
  case 3: return <StepAttachments />;
}

// 4. Validation & submission
await submitRequest(formData);

// 5. Navigation
useNavigate() for routing
```

### Layout Components
- `Navbar.jsx` - Top navigation (hidden on `/admin/` routes)
- `Footer.jsx` - Footer (global)
- `PageHeader.jsx` - Section headers
- `AdminSidebar.jsx` - Admin navigation menu

### Admin Components
- `AdminDashboard.jsx` - Main admin hub with map visualization
  - Leaflet map with CircleMarker clustering
  - Heatmap layer for request density
  - Auto-detects accident/disaster types from request text
  - Filtering by report type
- `AdminAnnouncement.jsx` - Announcement CRUD
- `AdminAuditLogs.jsx` - Activity log viewer
- `AdminLogin.jsx` - JWT authentication form

### Page Components
- `Home.jsx` - Landing page with service cards
- `Services.jsx` - Service catalog
- `Announcements.jsx` - Announcement list display
- `MediaArchive.jsx` - Published media browser
- `Contact.jsx` - Contact form

### Key Hook Patterns
```jsx
// Data fetching with useEffect
useEffect(() => {
  api.get('/announcements/').then(res => setData(res.data));
}, []);

// Navigation with useNavigate
const navigate = useNavigate();
navigate('/request/social-media');

// Location-based routing
const location = useLocation();
if (location.pathname.startsWith('/admin/')) hideNavbar = true;

// Form state management with useState + useRef
const [formState, setFormState] = useState({...});
const fileInputRef = useRef(null);
```

### Icon Library
Uses `lucide-react` for consistent icon set:
```jsx
import { ChevronLeft, Video, Image, Calendar, User, Mail, MapPin } from 'lucide-react';
```

---

## 5. DATABASE SCHEMA KEY RELATIONSHIPS

### User & Role System
```sql
Role
├── role_id (PK)
└── role_name (choice: citizen, staff, admin)

User (extends Django User)
├── id (PK, Django User)
├── username (unique)
├── email
├── name
├── role_id (FK → Role)
└── created_at
```

### Request Workflow
```sql
Requester
├── requester_id (PK)
├── agency_name
├── contact_person
├── email (searchable)
├── address
├── barangay (choice: 57 options)
├── latitude, longitude (auto-geocoded)
└── created_at

Request
├── request_id (PK)
├── requester_id (FK → Requester, CASCADE)
├── status_id (FK → Status, SET_NULL)
├── request_type (choice: 9 types)
├── details (text search field)
├── submitted_at (indexed)
├── updated_at
└── result_link (optional URL)

Status
├── status_id (PK)
└── status_name (e.g., pending, approved, rejected)

Approval
├── approval_id (PK)
├── request_id (FK → Request, CASCADE)
├── approved_by (FK → User)
├── approval_status (pending/approved/rejected)
├── remarks (optional)
└── approved_at
```

### Content & Media
```sql
Announcement
├── announcement_id (PK)
├── title
├── body (indexed for search)
├── category (e.g., General, Event, Advisory)
├── department (default: Office of the Mayor)
├── pinned (ordering priority)
└── created_at (ordered DESC)

AnnouncementAttachment
├── attachment_id (PK)
├── announcement_id (FK → Announcement, CASCADE)
├── file (FileField, upload_to path varies)
└── name (display name)

MediaFile
├── file_id (PK)
├── request_id (FK → Request, CASCADE)
├── file_type_id (FK → FileType)
├── file_name
├── file_path
├── file_size (bytes)
├── category (media/document)
├── description
└── uploaded_at

Event
├── event_id (PK)
├── request_id (FK → Request, CASCADE)
├── event_type_id (FK → EventType)
├── event_title
├── event_date
├── time_start, time_end
```

### Audit & Notifications
```sql
ActivityLog
├── log_id (PK)
├── user_id (FK → User, SET_NULL)
├── action (e.g., CREATE REQUEST, UPDATE REQUESTER)
├── description (text)
└── created_at (ordered DESC, indexed)

Notification
├── notification_id (PK)
├── user_id (FK → User, CASCADE)
├── notification_type (choice: 5 types)
├── message (text)
├── is_read (default: False)
├── email_sent (tracking)
└── created_at (ordered DESC)
```

---

## 6. NAMING CONVENTIONS & FILE ORGANIZATION

### Backend Conventions

**Model Naming** (Django):
- Singular: `User`, `Request`, `Announcement`
- Primary keys: `{model_name}_id` (auto-increment)
- Foreign keys: `{related_model}_id`
- Choice fields: `{field}_CHOICES` constant

**File Structure**:
```
app/
├── models.py          # Database models
├── views.py           # DRF ViewSets
├── serializers.py     # DRF Serializers
├── urls.py            # URL routing (uses DefaultRouter)
├── admin.py           # Django admin
├── permissions.py     # Custom permission classes (if needed)
├── utils.py           # Utility functions
└── migrations/        # Database migrations
```

**URL Patterns**:
- Prefix: `/api/{resource}/`
- Pluralized resource names: `requesters`, `requests`, `announcements`
- Action suffix: `@action(detail=True)` for detail routes

**Serializer Naming**:
- `{ModelName}Serializer`
- Computed fields: `{field}_display` or custom method
- Nested: `{RelatedModel}Serializer`

### Frontend Conventions

**Component Naming**:
- Capitalized PascalCase: `Home.jsx`, `AdminDashboard.jsx`
- Request forms numbered: `1socialmedia.jsx`, `2imagelayout.jsx`, etc.
- App entry: `App.jsx`, `main.jsx`

**File Structure**:
```
Component/
├── ComponentName.jsx      # Component code
└── ComponentName.css      # Scoped CSS
```

**CSS Naming** (within component files):
- Class names relate to component: `.home-container`, `.request-form`
- Utility: `.step-indicator`, `.field-input`
- BEM-inspired but relaxed: `block__element--modifier`

**Constants Organization**:
```jsx
// Top of file after imports
const STEPS = [...];
const REQUEST_TYPES = [...];
const INITIAL_STATE = {...};
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
```

**Import Organization**:
1. React imports
2. React Router imports
3. UI library imports (lucide-react)
4. API/Services
5. CSS imports
6. Local constants/utils

---

## 7. CONFIGURATION & ENVIRONMENT SETUP

### Backend Configuration (`config/settings.py`)

**Database Setup**:
```python
# PostgreSQL if DB_NAME env set, else SQLite
if db_name:
    DATABASES = {'default': {'ENGINE': 'postgresql', ...}}
else:
    DATABASES = {'default': {'ENGINE': 'sqlite3', ...}}
```

**Environment Variables** (via `python-decouple`):
```
SECRET_KEY          # Django secret
DEBUG               # Debug mode
DB_NAME, DB_ENGINE, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT
ALLOWED_HOSTS       # Default: ['*']
```

**Installed Apps** (12 apps + DRF):
```python
INSTALLED_APPS = [
    'django.contrib.*',           # Standard Django
    'rest_framework',             # DRF
    'rest_framework_simplejwt',   # JWT auth
    'corsheaders',                # CORS
    'drf_spectacular',            # OpenAPI docs
    # Custom apps:
    'users', 'requests_app', 'events', 'media', 'logs',
    'notifications', 'announcements', 'dashboard',
]
```

**CORS Configuration**:
```python
MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # First in middleware
    ...
]
# Likely configured to allow frontend origin in production
```

**JWT Configuration** (simplejwt):
```python
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(...),
    'REFRESH_TOKEN_LIFETIME': timedelta(...),
}
```

**Swagger/OpenAPI Documentation**:
```python
# Enabled by drf_spectacular
GET /api/schema/              # OpenAPI schema
GET /api/docs/                # Swagger UI
```

**File Upload Settings**:
```python
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media_files'
```

### Frontend Configuration (`vite.config.js`)

**Vite Setup**:
```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000'  // Dev proxy to Django
    }
  }
})
```

**Environment Variables**:
```javascript
// Accessed via import.meta.env
VITE_API_BASE_URL  // e.g., http://localhost:8000/api
```

**Base URL Setup** (`services/api.js`):
```javascript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  headers: {'Content-Type': 'application/json'}
});
```

### Scripts & Utilities

**Backend**:
- `manage.py` - Django management
- `scripts/` folder for admin tasks
  - `create_analytics_data.py` - Test data generation
  - `create_default_statuses.py` - Status initialization
  - `verify_dummy_disasters.py` - Data validation

**Frontend**:
```json
{
  "dev": "vite",
  "build": "vite build",
  "lint": "eslint .",
  "preview": "vite preview"
}
```

### Dependencies

**Critical Backend Packages**:
- `djangorestframework==3.17.1` - REST framework
- `djangorestframework_simplejwt==5.5.1` - JWT auth
- `django-cors-headers==4.9.0` - CORS support
- `drf-spectacular==0.29.0` - OpenAPI/Swagger
- `geopy==2.4.1` - Geocoding (Nominatim)
- `pillow==12.2.0` - Image processing
- `openpyxl==3.1.5` - Excel export
- `reportlab==4.5.0` - PDF generation
- `psycopg2-binary==2.9.12` - PostgreSQL driver

**Critical Frontend Packages**:
- `react==19.2.5` - UI framework
- `react-router-dom==7.14.2` - Routing
- `axios==1.7.2` - HTTP client
- `react-leaflet==5.0.0` - Map component
- `lucide-react==1.20.0` - Icon library

---

## 8. COMMON DEVELOPMENT PATTERNS

### API Error Handling (Frontend)
```javascript
// Automatic token refresh on 401
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response.status === 401 && tokenExpired) {
      // Attempt refresh; redirect to login on failure
    }
  }
);
```

### Logging & Audit Trail (Backend)
```python
from logs.utils import log_action

# Usage in any view/viewset
log_action(user, 'CREATE REQUEST', f'Created request #{id}')
# Automatically records in ActivityLog with timestamp
```

### Notifications (Backend)
```python
from notifications.utils import send_notification

# Usage
send_notification(
    user=user,
    message='Your request has been submitted',
    notification_type='request_submitted'
)
# Saves to DB and sends email (if configured)
```

### Permission Checking (Backend)
```python
from users.permissions import IsStaffOrAdmin, IsOwnerOrStaff

# ViewSet-level permissions
permission_classes = [IsStaffOrAdmin]

# Or object-level checks
def has_object_permission(self, request, view, obj):
    # Staff: full access
    # Citizens: only own objects
```

### Geolocation (Backend - Automatic)
```python
# In Requester.save()
geolocator = Nominatim(user_agent="archive_pio", timeout=5)
location = geolocator.geocode(address, barangay, "Gumaca, Quezon")
# Fallback to hardcoded barangay coordinates if timeout
```

### Map Visualization (Frontend)
```jsx
// AdminDashboard uses Leaflet
<MapContainer center={GUMACA_CENTER} zoom={13}>
  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
  <CircleMarker positions for each request />
  <HeatmapLayer for request density />
</MapContainer>
```

### Multi-File Upload (Backend)
```python
# In create() or custom action
files = request.FILES.getlist('files')  # Get multiple files
for f in files:
    Model.objects.create(file=f, ...)
```

### Multi-Step Form (Frontend)
```jsx
// Manage step state
const [step, setStep] = useState(1);

// Validate before next
const handleNext = () => {
  if (validateStep(step)) setStep(step + 1);
};

// Submit on final step
const handleSubmit = async () => {
  const formData = new FormData();
  formData.append('requester_info', ...);
  formData.append('details', ...);
  attachments.forEach(f => formData.append('attachments', f));
  await submitRequest(formData);
};
```

---

## 9. SECURITY & AUTHENTICATION

### JWT Flow
1. **Login**: `POST /api/auth/login/` → Returns `access`, `refresh` tokens
2. **Usage**: Stored in `localStorage`, sent in `Authorization: Bearer {token}` header
3. **Refresh**: When access expires, `POST /api/auth/refresh/` with refresh token
4. **Logout**: Clear localStorage, redirect to login

### Permission Hierarchy
- **Anonymous**: Read public data (announcements)
- **Authenticated Citizens**: Submit requests, view own data
- **Staff/Admin**: Create announcements, approve requests, view audit logs
- **Superuser**: Full Django admin access

### CORS Policy
- Currently wildcard `ALLOWED_HOSTS = ['*']` and CORS enabled
- **Production**: Restrict to known frontend domains

---

## 10. QUICK START FOR NEW DEVELOPERS

### Backend Setup
```bash
cd archive-pio
python -m venv venv
source venv/Scripts/activate  # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
# Access: http://localhost:8000/api/docs/
```

### Frontend Setup
```bash
cd archive-pio-frontend
npm install
npm run dev
# Access: http://localhost:5173/
```

### Key Files to Understand First
1. `config/settings.py` - Understand installed apps, middleware
2. `requests_app/models.py` - Core business model
3. `requests_app/views.py` - API endpoint patterns
4. `requests_app/serializers.py` - Data serialization
5. `src/App.jsx` - Frontend routing
6. `src/services/api.js` - API client setup
7. `src/components/Requests/` - Form component patterns

### Common Tasks

**Add a new API endpoint**:
1. Define in model
2. Create serializer
3. Create viewset
4. Register in router
5. Implement permission classes

**Add a new React component**:
1. Create `.jsx` and `.css` files
2. Use existing hooks patterns (useEffect, useState, useNavigate)
3. Call API via `api.js` service
4. Add route to `App.jsx`

**Add logging**:
```python
from logs.utils import log_action
log_action(request.user, 'ACTION_NAME', 'description')
```

**Send notification**:
```python
from notifications.utils import send_notification
send_notification(user, 'message', 'notification_type')
```

---

## Conclusion

This codebase follows Django REST Framework conventions with a clean microservices app structure on the backend, and a modern component-based React application on the frontend. The architecture supports a complex workflow system with proper audit trails, notifications, and geolocation-based tracking—all tailored for a public information office's document and media request management.

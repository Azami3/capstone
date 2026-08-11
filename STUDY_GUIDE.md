# 📚 Capstone Archive PIO - Complete Study Guide

**Project**: Full-Stack Application for Public Information Request Archiving  
**Created**: 2026-06-21  
**Tech Stack**: Django + React + PostgreSQL/SQLite

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Backend Deep Dive](#backend-deep-dive)
4. [Frontend Deep Dive](#frontend-deep-dive)
5. [Database Schema](#database-schema)
6. [API Reference](#api-reference)
7. [Development Workflows](#development-workflows)
8. [Common Patterns](#common-patterns)
9. [Debugging Guide](#debugging-guide)
10. [Deployment Guide](#deployment-guide)

---

## Project Overview

### Purpose
Archive PIO is a system designed to manage public information requests (PIRs) from citizens and agencies. It enables:
- **Citizens/Agencies**: Submit requests for different types of media coverage
- **Staff**: Review, approve, and process requests
- **Admins**: Manage users, view analytics, audit activities
- **Public**: Browse announcements and media archive

### Core Business Process
```
1. Requester submits Request (for one of 9 types)
2. System assigns Request ID + geolocation
3. Staff reviews → Creates Event (APPROVED/REJECTED)
4. If approved → Media uploaded → Event (PUBLISHED)
5. Activity logged throughout
6. Notifications sent to requester
```

### 9 Request Types
1. **Social Media Content** - Posts for social channels
2. **Image Editing** - Photo manipulation services
3. **Printed Media** - Print-ready materials
4. **Photo Coverage** - Photographic documentation
5. **Video Coverage** - Video documentation
6. **Video Editing** - Post-production video work
7. **Radio Program** - Audio broadcast content
8. **Live Streaming** - Real-time broadcast
9. **Citizen Complaints** - Public grievance reports

### Key Statistics (Sample Data Included)
- **391** disaster reports (6 types: flood, landslide, strong wind, fire, storm surge)
- **590** accident reports (5 types: motorcycle, vehicle collision, pedestrian, bicycle, other)
- **60** barangays in Gumaca, Quezon (geographic coverage area)

---

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      FRONTEND (React + Vite)                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Routes: Dashboard, Requests, Admin, Announcements, etc. │   │
│  │ State: React hooks (useState, useContext)               │   │
│  │ API Client: Axios + JWT auto-refresh                   │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                             ↕ HTTP/REST
┌─────────────────────────────────────────────────────────────────┐
│                     BACKEND (Django + DRF)                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  12 Apps: users, requests_app, dashboard, media, etc.   │  │
│  │  Models ↔ Serializers ↔ ViewSets ↔ URLs               │  │
│  │  Auth: JWT tokens with refresh mechanism               │  │
│  │  Logging: All CRUD operations tracked                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                             ↕ ORM
┌─────────────────────────────────────────────────────────────────┐
│                    DATABASE (SQLite/PostgreSQL)                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Tables: User, Requester, Request, Media, Logs, etc.   │  │
│  │  Relationships: ForeignKey, OneToOne, ManyToMany       │  │
│  │  Migrations: Version-controlled schema changes         │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| **Backend Framework** | Django | 6.0.4 | Web framework |
| **REST API** | Django REST Framework | 3.17.1 | RESTful API serialization |
| **Frontend** | React | 19.2.5 | UI framework |
| **Build Tool** | Vite | 8.0.10 | Fast bundler |
| **Routing** | React Router | 7.14.2 | Frontend navigation |
| **HTTP Client** | Axios | 1.7.2 | HTTP requests |
| **Maps** | Leaflet + react-leaflet | 1.9.4 | Geospatial visualization |
| **Auth** | JWT (SimpleJWT) | 5.5.1 | Token-based auth |
| **Documentation** | drf-spectacular | 0.29.0 | API docs generation |
| **Database** | SQLite/PostgreSQL | - | Data storage |

---

## Backend Deep Dive

### Directory Structure

```
archive-pio/
├── config/                 # Global Django configuration
│   ├── settings.py        # All settings (DB, CORS, apps)
│   ├── urls.py            # Main URL routing
│   ├── wsgi.py            # Production server entry
│   └── asgi.py            # Async server entry
│
├── users/                 # User management & auth
│   ├── models.py          # User model, permissions
│   ├── views.py           # Login, registration endpoints
│   ├── serializers.py     # User serialization
│   └── permissions.py     # Custom permission classes
│
├── requests_app/          # Core request management
│   ├── models.py          # Requester, Request models
│   ├── views.py           # Request CRUD endpoints
│   ├── serializers.py     # Request serialization
│   └── urls.py            # Request routes
│
├── dashboard/             # Analytics & insights
│   ├── models.py          # DisasterReport, AccidentReport
│   ├── views.py           # Analytics endpoints
│   └── serializers.py     # Data serialization
│
├── media/                 # File management
│   ├── models.py          # MediaFile model
│   ├── views.py           # Upload/download endpoints
│   └── serializers.py     # File metadata
│
├── announcements/         # Public announcements
│   ├── models.py          # Announcement model
│   ├── views.py           # CRUD endpoints
│   └── serializers.py     # Announcement serialization
│
├── logs/                  # Activity audit trail
│   ├── models.py          # ActivityLog model
│   ├── views.py           # Audit log endpoints
│   └── utils.py           # log_action() helper
│
├── events/                # Request status events
│   ├── models.py          # Event model
│   ├── views.py           # Event endpoints
│   └── serializers.py     # Event serialization
│
├── notifications/         # User notifications
│   ├── models.py          # Notification model
│   ├── views.py           # Notification endpoints
│   └── utils.py           # Notification creation
│
├── scripts/               # Utility scripts
│   ├── create_analytics_data.py    # Generate dummy data
│   ├── verify_dummy_disasters.py   # Verify data
│   ├── create_default_statuses.py  # Setup status options
│   └── ... (other utilities)
│
├── manage.py              # Django CLI
├── requirements.txt       # Python dependencies
└── db.sqlite3            # Dev database (SQLite)
```

### Key Models Explained

#### 1. **Requester Model**
Represents an agency or citizen submitting requests.

```python
class Requester:
    requester_id: int (auto-increment)
    agency_name: str
    contact_person: str
    contact_number: str
    email: str
    address: str
    barangay: str (choice field, 60 barangays)
    latitude: decimal (auto-set from barangay)
    longitude: decimal (auto-set from barangay)
    created_at: datetime
```

**Why**: Tracks WHO is making requests. Essential for notifications and audit trails.

#### 2. **Request Model** (Core)
Main object representing a public information request.

```python
class Request:
    request_id: int
    requester: ForeignKey → Requester
    request_type: str (choice: 9 types)
    title: str
    description: str
    status: str (choice: pending, approved, rejected, published)
    priority: int (1-5, default 3)
    date_requested: date
    date_needed: date
    barangay: str
    latitude: decimal
    longitude: decimal
    created_at: datetime
    updated_at: datetime
    is_active: bool
```

**Why**: Central entity. All other data (media, events, logs) relate to requests.

#### 3. **Event Model**
Tracks status changes for a request.

```python
class Event:
    event_id: int
    request: ForeignKey → Request
    status: str (CREATED, APPROVED, REJECTED, PUBLISHED, etc.)
    created_at: datetime
    created_by: ForeignKey → User
    comments: str
```

**Why**: Audit trail. Shows how a request progressed through the system.

#### 4. **MediaFile Model**
Stores uploaded files and metadata.

```python
class MediaFile:
    media_id: int
    request: ForeignKey → Request
    file: FileField (uploaded path)
    file_type: str (detected: image, video, audio, etc.)
    file_name: str
    file_size: int (bytes)
    category: str
    description: str
    uploaded_by: ForeignKey → User
    uploaded_at: datetime
```

**Why**: Tracks all deliverables (photos, videos, edits, etc.).

#### 5. **ActivityLog Model**
Complete audit trail of all operations.

```python
class ActivityLog:
    log_id: int
    user: ForeignKey → User
    action: str (CREATE, UPDATE, DELETE, APPROVE, etc.)
    model_name: str (Request, MediaFile, etc.)
    object_id: int
    timestamp: datetime
    changes: json (old values vs new values)
    ip_address: str
```

**Why**: Compliance & security. Every change is logged.

#### 6. **DisasterReport Model** (Analytics)
Data for emergency analytics and prediction.

```python
class DisasterReport:
    disaster_type: str (flood, landslide, strong_wind, fire, storm_surge)
    barangay: str
    latitude: decimal
    longitude: decimal
    severity: str (low, moderate, severe)
    affected_families: int
    evacuated_persons: int
    active_advisory: bool
    description: str
    date_reported: date
    created_at: datetime
```

**Why**: Feed predictions, analytics dashboards, public awareness.

#### 7. **AccidentReport Model** (Analytics)
Traffic and safety incident data.

```python
class AccidentReport:
    accident_type: str (motorcycle, vehicle_collision, pedestrian, bicycle, other)
    barangay: str
    latitude: decimal
    longitude: decimal
    severity: str (minor, moderate, severe)
    injured_count: int
    fatality_count: int
    description: str
    date_reported: date
    created_at: datetime
```

**Why**: Safety analytics, prediction models, public health metrics.

### Django App Purpose Summary

| App | Purpose | Key Models |
|-----|---------|------------|
| `users` | Authentication, user profiles, permissions | User, Permission |
| `requests_app` | Core request management | Requester, Request, RequestEvent |
| `media` | File uploads, storage, retrieval | MediaFile |
| `events` | Status change tracking | Event |
| `logs` | Activity audit trail | ActivityLog |
| `announcements` | Public information | Announcement |
| `notifications` | User notifications | Notification |
| `dashboard` | Analytics & predictions | DisasterReport, AccidentReport |

### API Endpoint Patterns

#### Authentication
```
POST   /api/auth/login/           # Get tokens (email + password)
POST   /api/auth/token/refresh/   # Refresh expired token
POST   /api/auth/logout/          # Revoke tokens
GET    /api/auth/user/            # Get current user info
```

#### Requests (Main CRUD)
```
GET    /api/requests/              # List all (paginated)
POST   /api/requests/              # Create new request
GET    /api/requests/{id}/         # Get single request
PATCH  /api/requests/{id}/         # Update request
DELETE /api/requests/{id}/         # Delete request
GET    /api/requests/{id}/events/  # Get request's events
POST   /api/requests/{id}/approve/ # Approve request
POST   /api/requests/{id}/reject/  # Reject request
```

#### Media
```
POST   /api/media/upload/          # Upload file (multipart)
GET    /api/media/                 # List media files
GET    /api/media/{id}/            # Get media details
DELETE /api/media/{id}/            # Delete media
```

#### Analytics
```
GET    /api/dashboard/stats/       # Overall statistics
GET    /api/dashboard/disasters/   # Disaster data
GET    /api/dashboard/accidents/   # Accident data
GET    /api/dashboard/heatmap/     # Request density heatmap
```

#### Audit & Admin
```
GET    /api/audit-logs/            # Activity audit trail
GET    /api/announcements/         # Public announcements
GET    /api/users/                 # User list (admin only)
```

### Important Utilities

#### Logging Function
```python
# In logs/utils.py
from logs.utils import log_action

# Usage
log_action(
    user=request.user,
    action='APPROVE',
    model_name='Request',
    object_id=request_id,
    changes={'status': ('pending', 'approved')}
)
```

#### Geolocation
```python
# In requests_app/models.py
BARANGAY_COORDINATES = {
    'adia_bitaog': (14.1800, 121.5200),
    # ... 60 total barangays with lat/lng
}

# Auto-set coordinates when saving Request
if not self.latitude and self.barangay in BARANGAY_COORDINATES:
    lat, lng = BARANGAY_COORDINATES[self.barangay]
    self.latitude = lat
    self.longitude = lng
```

---

## Frontend Deep Dive

### Directory Structure

```
archive-pio-frontend/
├── src/
│   ├── components/
│   │   ├── Dashboard/          # Analytics dashboards
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── AnalyticsDashboard.jsx
│   │   │   └── *.css
│   │   │
│   │   ├── Requests/           # Request submission & management
│   │   │   ├── RequestForm.jsx
│   │   │   ├── 1SocialMedia.jsx
│   │   │   ├── 2ImageEditing.jsx
│   │   │   ├── 3PrintedMedia.jsx
│   │   │   ├── 4PhotoCoverage.jsx
│   │   │   ├── 5VideoCoverage.jsx
│   │   │   ├── ... (9 total types)
│   │   │   └── *.css
│   │   │
│   │   ├── Admin/              # Admin controls
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── UserManagement.jsx
│   │   │   └── *.css
│   │   │
│   │   ├── Common/             # Shared components
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Loading.jsx
│   │   │   └── *.css
│   │   │
│   │   └── Auth/               # Authentication
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       └── *.css
│   │
│   ├── services/
│   │   └── api.js              # Centralized Axios instance
│   │
│   ├── App.jsx                 # Main router & layout
│   ├── main.jsx                # React entry point
│   ├── App.css                 # Global styles
│   └── index.css               # Styles
│
├── public/                     # Static assets
├── vite.config.js             # Build configuration
├── eslint.config.js           # Linting rules
├── package.json               # Dependencies
└── index.html                 # HTML template
```

### React Architecture

#### API Service Layer (`services/api.js`)

```javascript
// Centralized axios instance with JWT auto-refresh
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
});

// Auto-add JWT token to requests
api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Refresh token logic
      const refresh = localStorage.getItem('refresh_token');
      // ... refresh and retry
    }
    return Promise.reject(error);
  }
);

export default api;
```

**Why**: Single source of truth for API calls. Eliminates repetitive auth handling.

#### Component Pattern

```javascript
// Example: Requests/5VideoCoverage.jsx
import { useState, useEffect } from 'react';
import api from '../../services/api';
import './5VideoCoverage.css';

export default function VideoCoverage() {
  // 1. State management
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date_needed: '',
    // ... other fields
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 2. Side effects (fetch data on mount)
  useEffect(() => {
    // Fetch requester data or previous submissions
    api.get('/requests/')
      .then(res => setRequests(res.data.results))
      .catch(err => setError(err.message));
  }, []);

  // 3. Event handlers
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/requests/', {
        ...formData,
        request_type: 'video_coverage'
      });
      alert('Request submitted!');
      // Redirect or reset
    } catch (err) {
      setError(err.response?.data?.detail || 'Error submitting');
    } finally {
      setLoading(false);
    }
  };

  // 4. JSX rendering
  return (
    <div className="video-coverage-form">
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Request title"
          value={formData.title}
          onChange={e => setFormData({ ...formData, title: e.target.value })}
        />
        {/* More form fields */}
        <button type="submit" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Request'}
        </button>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
```

#### Routing (`App.jsx`)

```javascript
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard/AdminDashboard';
import RequestForm from './components/Requests/RequestForm';
import VideoRequest from './components/Requests/5VideoCoverage';
import Login from './components/Auth/Login';
// ... more imports

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/requests/video" element={<VideoRequest />} />
        {/* ... more routes */}
      </Routes>
    </BrowserRouter>
  );
}
```

### Key UI Features

#### 1. Maps Visualization (Leaflet)
```javascript
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export function RequestMap({ requests }) {
  return (
    <MapContainer center={[14.19, 121.52]} zoom={11}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {requests.map(req => (
        <Marker key={req.id} position={[req.latitude, req.longitude]}>
          <Popup>{req.title}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
```

#### 2. Analytics Dashboard
- Request statistics (total, pending, approved, published)
- Time-series charts (requests over time)
- Heatmaps (geographic distribution)
- Type breakdown (pie charts)

#### 3. Request Forms
- Dynamic forms for 9 request types
- File upload with drag-and-drop
- Geolocation (barangay selection)
- Validation before submission

---

## Database Schema

### Entity Relationship Diagram

```
┌─────────────┐
│    User     │
├─────────────┤
│ id (PK)     │
│ email       │
│ role        │
│ created_at  │
└─────────────┘
      ↑
      │ (created_by)
      │
┌─────────────────┐
│    Request      │ ←─────┐
├─────────────────┤       │
│ request_id (PK) │       │
│ requester_id    │       │
│ request_type    │       │
│ status          │       │
│ title           │       │
│ created_at      │       │
└─────────────────┘       │
      ↑                   │
      │                   │
    1 │                   │ 1..*
      │                   │
      └─────────────┬─────┘
                    │
            ┌───────┴────────┐
            │                │
       ┌────────────┐  ┌──────────┐
       │  MediaFile │  │  Event   │
       ├────────────┤  ├──────────┤
       │ media_id   │  │ event_id │
       │ request_id │  │ status   │
       │ file       │  │ created_at
       │ file_type  │  └──────────┘
       └────────────┘

┌─────────────────┐
│ Requester       │
├─────────────────┤
│ requester_id(PK)│
│ agency_name     │
│ barangay        │
│ latitude        │
│ longitude       │
└─────────────────┘

┌──────────────────┐
│ ActivityLog      │
├──────────────────┤
│ log_id (PK)      │
│ user_id          │
│ action           │
│ model_name       │
│ object_id        │
│ timestamp        │
└──────────────────┘

┌──────────────────┐
│ DisasterReport   │
├──────────────────┤
│ disaster_type    │
│ severity         │
│ affected_families│
│ barangay         │
│ latitude         │
│ longitude        │
└──────────────────┘

┌──────────────────┐
│ AccidentReport   │
├──────────────────┤
│ accident_type    │
│ severity         │
│ injured_count    │
│ fatality_count   │
│ barangay         │
│ latitude         │
│ longitude        │
└──────────────────┘
```

### Relationship Summary

| Relationship | Type | Purpose |
|--------------|------|---------|
| User → ActivityLog | 1..* | Track who performed actions |
| Request → MediaFile | 1..* | A request can have multiple media files |
| Request → Event | 1..* | Track request status progression |
| Requester → Request | 1..* | One requester submits multiple requests |
| User → Request (approver) | 1..* | Track who approved/rejected |

---

## API Reference

### Authentication Endpoints

#### Login
```
POST /api/auth/login/
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response (200):
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

#### Refresh Token
```
POST /api/auth/token/refresh/
Content-Type: application/json

{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}

Response (200):
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

### Request Management

#### Create Request
```
POST /api/requests/
Content-Type: application/json
Authorization: Bearer <access_token>

{
  "request_type": "video_coverage",
  "requester": {
    "agency_name": "City Hall",
    "contact_person": "John Doe",
    "contact_number": "09123456789",
    "email": "john@cityhall.gov",
    "barangay": "adia_bitaog"
  },
  "title": "Video Coverage of Community Event",
  "description": "Need professional video coverage for our barangay fiesta",
  "date_needed": "2026-07-15",
  "priority": 3
}

Response (201):
{
  "request_id": 123,
  "status": "pending",
  "created_at": "2026-06-21T10:30:00Z",
  ...
}
```

#### List Requests
```
GET /api/requests/?page=1&limit=10
Authorization: Bearer <access_token>

Response (200):
{
  "count": 45,
  "next": "http://api.local/requests/?page=2",
  "previous": null,
  "results": [
    {
      "request_id": 123,
      "status": "pending",
      ...
    },
    ...
  ]
}
```

#### Get Request Details
```
GET /api/requests/123/
Authorization: Bearer <access_token>

Response (200):
{
  "request_id": 123,
  "status": "approved",
  "media": [...],
  "events": [...],
  ...
}
```

#### Approve Request
```
POST /api/requests/123/approve/
Authorization: Bearer <access_token>

{
  "comments": "Approved for processing"
}

Response (200):
{
  "status": "approved",
  ...
}
```

### Media Upload

#### Upload File
```
POST /api/media/upload/
Authorization: Bearer <access_token>

Form Data:
- request_id: 123
- file: <binary file>
- category: "raw_footage"
- description: "Raw video from barangay event"

Response (201):
{
  "media_id": 456,
  "file_name": "barangay_event_raw.mp4",
  "file_type": "video",
  "file_size": 1048576,
  "uploaded_at": "2026-06-21T11:00:00Z"
}
```

### Analytics

#### Get Dashboard Stats
```
GET /api/dashboard/stats/
Authorization: Bearer <access_token>

Response (200):
{
  "total_requests": 1250,
  "pending": 230,
  "approved": 890,
  "published": 120,
  "requests_by_type": {
    "video_coverage": 250,
    "social_media": 300,
    ...
  }
}
```

#### Get Disaster Data
```
GET /api/dashboard/disasters/
Authorization: Bearer <access_token>

Response (200):
{
  "total": 391,
  "by_type": {
    "flood": 39,
    "landslide": 43,
    ...
  },
  "by_severity": {
    "low": 74,
    "moderate": 76,
    "severe": 61
  },
  "total_affected": 46858,
  "total_evacuated": 180519
}
```

---

## Development Workflows

### Local Setup

#### 1. Backend Setup
```bash
# Clone repo
cd archive-pio

# Create virtual environment
python -m venv venv
source venv/Scripts/activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Load fixtures (if any)
python manage.py loaddata initial_data.json

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

#### 2. Frontend Setup
```bash
cd archive-pio-frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Frontend will be at http://localhost:5173
```

### Adding a New Feature

#### Scenario: Add "Certificate Printing" Request Type

**Step 1: Backend - Add Model Choice**
```python
# requests_app/models.py
REQUEST_TYPE_CHOICES = [
    ('certificate_printing', 'Certificate Printing'),  # New
    ('video_coverage', 'Video Coverage'),
    # ... other types
]
```

**Step 2: Backend - Create Serializer**
```python
# requests_app/serializers.py
class CertificatePrintingSerializer(serializers.ModelSerializer):
    # Custom fields if needed
    class Meta:
        model = Request
        fields = ['request_id', 'title', 'quantity', 'template_type', ...]
```

**Step 3: Backend - Create ViewSet**
```python
# requests_app/views.py
class CertificatePrintingViewSet(ModelViewSet):
    queryset = Request.objects.filter(request_type='certificate_printing')
    serializer_class = CertificatePrintingSerializer
    permission_classes = [IsAuthenticated]
```

**Step 4: Backend - Register URL**
```python
# requests_app/urls.py
router.register(r'certificates', CertificatePrintingViewSet)
```

**Step 5: Frontend - Create Component**
```javascript
// components/Requests/10CertificatePrinting.jsx
import { useState } from 'react';
import api from '../../services/api';

export default function CertificatePrinting() {
  const [formData, setFormData] = useState({
    title: '',
    quantity: '',
    template_type: 'standard',
    // ...
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/requests/', {
      ...formData,
      request_type: 'certificate_printing'
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
}
```

**Step 6: Frontend - Add Route**
```javascript
// App.jsx
import CertificatePrinting from './components/Requests/10CertificatePrinting';

// In Routes:
<Route path="/requests/certificates" element={<CertificatePrinting />} />
```

### Modifying Database Schema

```bash
# 1. Update model
# requests_app/models.py
class Request(models.Model):
    # ... existing fields ...
    certificate_count = models.IntegerField(null=True, blank=True)  # New field

# 2. Create migration
python manage.py makemigrations requests_app

# 3. Review migration
# migrations/XXXX_add_certificate_count.py

# 4. Apply migration
python manage.py migrate requests_app

# 5. Update serializer
# requests_app/serializers.py
class RequestSerializer(serializers.ModelSerializer):
    class Meta:
        fields = [..., 'certificate_count']  # Add new field
```

### Running Tests

```bash
# Run all tests
python manage.py test

# Run specific app tests
python manage.py test users

# Run with verbose output
python manage.py test --verbosity=2

# Run with coverage
pip install coverage
coverage run --source='.' manage.py test
coverage report
```

### Generating Dummy Data

```bash
# Create analytics data for predictions
python scripts/create_analytics_data.py

# Output:
# ✓ Created 180 disaster reports
# ✓ Created 280 accident reports
# ==================================================
# ANALYTICS DATA SUMMARY
# ✓ DISASTERS: 391 total reports
# ✓ ACCIDENTS: 590 total reports
```

---

## Common Patterns

### Permission-Based Access

#### Backend
```python
# In views.py
from rest_framework.permissions import IsAuthenticated
from users.permissions import IsStaff, IsOwnerOrReadOnly

class RequestViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]
    
    def get_queryset(self):
        # Allow users to see only their own requests
        if self.request.user.is_staff:
            return Request.objects.all()
        return Request.objects.filter(requester=self.request.user)
```

#### Frontend
```javascript
// Conditionally render based on user role
import { useAuth } from './context/AuthContext';

export function AdminPanel() {
  const { user } = useAuth();
  
  if (!user || !user.is_staff) {
    return <div>Access Denied</div>;
  }
  
  return (
    // Admin UI
  );
}
```

### Error Handling

#### Backend
```python
# Consistent error responses
from rest_framework.exceptions import ValidationError

class RequestViewSet(ModelViewSet):
    def create(self, request):
        try:
            # Validate data
            if not request.data.get('title'):
                raise ValidationError({'title': 'This field is required'})
            # Create object
            return Response(serializer.data, status=201)
        except ValidationError as e:
            return Response(e.detail, status=400)
        except Exception as e:
            return Response(
                {'detail': 'Internal server error'},
                status=500
            )
```

#### Frontend
```javascript
const handleSubmit = async (e) => {
  try {
    const response = await api.post('/requests/', formData);
    // Success
  } catch (error) {
    if (error.response?.status === 400) {
      // Validation errors
      const errors = error.response.data;
      setFormErrors(errors);
    } else if (error.response?.status === 401) {
      // Not authenticated
      redirectToLogin();
    } else {
      // Generic error
      showAlert('An error occurred: ' + error.message);
    }
  }
};
```

### Pagination

#### Backend
```python
# DRF automatically paginates
# settings.py
REST_FRAMEWORK = {
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20
}

# Returns:
# {
#   "count": 100,
#   "next": "http://api/requests/?page=2",
#   "results": [...]
# }
```

#### Frontend
```javascript
const [page, setPage] = useState(1);
const [data, setData] = useState([]);

const loadPage = async (pageNum) => {
  const res = await api.get(`/requests/?page=${pageNum}`);
  setData(res.data.results);
};

return (
  <>
    {data.map(item => <Item key={item.id} {...item} />)}
    <button onClick={() => loadPage(page + 1)}>Next</button>
  </>
);
```

### File Uploads

#### Backend
```python
# Media upload with validation
class MediaFileViewSet(ModelViewSet):
    def create(self, request):
        file = request.FILES.get('file')
        
        # Validate file size (10MB max)
        if file.size > 10 * 1024 * 1024:
            raise ValidationError('File too large')
        
        # Detect file type
        file_type = self._detect_type(file.name)
        
        media = MediaFile.objects.create(
            request_id=request.data.get('request_id'),
            file=file,
            file_type=file_type,
            uploaded_by=request.user
        )
        return Response(MediaFileSerializer(media).data, status=201)
    
    def _detect_type(self, filename):
        ext = filename.split('.')[-1].lower()
        if ext in ['jpg', 'jpeg', 'png', 'gif']:
            return 'image'
        elif ext in ['mp4', 'avi', 'mov']:
            return 'video'
        return 'other'
```

#### Frontend
```javascript
const [file, setFile] = useState(null);

const handleUpload = async (e) => {
  const selectedFile = e.target.files[0];
  
  // Validate size
  if (selectedFile.size > 10 * 1024 * 1024) {
    alert('File too large (max 10MB)');
    return;
  }
  
  const formData = new FormData();
  formData.append('request_id', requestId);
  formData.append('file', selectedFile);
  
  try {
    const res = await api.post('/media/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    alert('File uploaded!');
  } catch (error) {
    alert('Upload failed: ' + error.message);
  }
};

return (
  <input type="file" onChange={handleUpload} />
);
```

---

## Debugging Guide

### Common Issues & Solutions

#### 1. CORS Error
**Error**: `Cross-Origin Request Blocked`

**Cause**: Frontend and backend not on same origin

**Solution**:
```python
# settings.py
CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',  # Frontend dev server
    'http://localhost:3000',
    'https://yourdomain.com',
]
```

#### 2. JWT Token Expired
**Error**: `401 Unauthorized`

**Cause**: Access token expired

**Solution**: Frontend auto-refreshes via axios interceptor. If not working:
```javascript
// Check localStorage
console.log(localStorage.getItem('access_token'));
console.log(localStorage.getItem('refresh_token'));

// Manual refresh
await api.post('/auth/token/refresh/', {
  refresh: localStorage.getItem('refresh_token')
});
```

#### 3. Database Migration Conflicts
**Error**: `Migration conflicts detected`

**Solution**:
```bash
# Show conflicts
python manage.py showmigrations --list

# Merge conflicts
python manage.py makemigrations --merge

# Apply all
python manage.py migrate
```

#### 4. File Upload Fails
**Error**: `400 Bad Request` on file upload

**Causes & Solutions**:
```
1. Missing 'Content-Type: multipart/form-data' header
   → Axios should set automatically with FormData

2. File size exceeds server limit
   → Check settings.py: DATA_UPLOAD_MAX_MEMORY_SIZE

3. Missing request_id
   → Ensure formData.append('request_id', requestId)
```

#### 5. "No such table" Error
**Error**: `DatabaseError: no such table: requests_app_request`

**Cause**: Migrations not applied

**Solution**:
```bash
python manage.py migrate
python manage.py migrate requests_app
```

#### 6. React Component Not Rendering
**Error**: Blank screen, no errors in console

**Debugging**:
```javascript
// Add console logs
useEffect(() => {
  console.log('Component mounted');
  api.get('/data/')
    .then(res => {
      console.log('Data fetched:', res.data);
      setData(res.data);
    })
    .catch(err => {
      console.error('Fetch error:', err);
    });
}, []);

// Check if data is truthy before rendering
{data && data.length > 0 ? (
  data.map(item => <div key={item.id}>{item.name}</div>)
) : (
  <div>No data</div>
)}
```

### Logging & Inspection

#### Backend Logging
```python
# Add to settings.py
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'DEBUG',
    },
}

# In views.py
import logging
logger = logging.getLogger(__name__)

logger.debug(f"Request type: {request_type}")
logger.info(f"Created request: {request_id}")
logger.error(f"Unexpected error: {str(e)}")
```

#### Frontend Logging
```javascript
// Development utilities
const DEBUG = import.meta.env.VITE_DEBUG === 'true';

export const log = {
  info: (msg, data) => DEBUG && console.log('ℹ️', msg, data),
  error: (msg, data) => console.error('❌', msg, data),
  success: (msg, data) => console.log('✅', msg, data),
};

// Usage
log.info('Fetching requests...');
api.get('/requests/')
  .then(res => log.success('Requests loaded', res.data))
  .catch(err => log.error('Failed to load', err));
```

### Database Inspection

```bash
# Interactive shell
python manage.py shell

# Python REPL
>>> from requests_app.models import Request, Requester
>>> Request.objects.all().count()  # Count records
45
>>> Request.objects.filter(status='pending')  # Filter
>>> req = Request.objects.get(id=1)  # Get one
>>> req.title
'Video Coverage of Community Event'
>>> req.requester.agency_name
'City Hall'
```

---

## Deployment Guide

### Pre-Deployment Checklist

- [ ] Set `DEBUG = False` in settings.py
- [ ] Configure `SECRET_KEY` (use environment variable)
- [ ] Update `ALLOWED_HOSTS` with production domain
- [ ] Change database from SQLite to PostgreSQL
- [ ] Configure `CORS_ALLOWED_ORIGINS` for production frontend URL
- [ ] Set up SSL/HTTPS
- [ ] Configure email backend for notifications
- [ ] Test file uploads with production storage
- [ ] Run migrations on production database
- [ ] Collect static files: `python manage.py collectstatic`
- [ ] Set up logging and monitoring
- [ ] Test JWT token refresh
- [ ] Backup database

### Production Setup

#### Environment Variables
```bash
# .env (production)
DEBUG=False
SECRET_KEY=your-secret-key-here-change-this
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
DATABASE_URL=postgresql://user:password@host:5432/archive_pio
CORS_ALLOWED_ORIGINS=https://yourdomain.com
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
```

#### Django Settings
```python
# settings.py
import os
from decouple import config

DEBUG = config('DEBUG', default=False, cast=bool)
SECRET_KEY = config('SECRET_KEY')
ALLOWED_HOSTS = config('ALLOWED_HOSTS', cast=lambda v: [s.strip() for s in v.split(',')])

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'archive_pio',
        'USER': config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST': config('DB_HOST'),
        'PORT': config('DB_PORT', default='5432'),
    }
}

# HTTPS
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_SECURITY_POLICY = {...}
```

#### Gunicorn Deployment
```bash
# Install
pip install gunicorn

# Run
gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4

# Systemd service (production)
# /etc/systemd/system/archive-pio.service
[Unit]
Description=Archive PIO Django App
After=network.target

[Service]
User=www-data
WorkingDirectory=/var/www/archive-pio
ExecStart=/var/www/archive-pio/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000

[Install]
WantedBy=multi-user.target
```

#### Nginx Configuration
```nginx
# /etc/nginx/sites-available/archive-pio
upstream django {
    server 127.0.0.1:8000;
}

server {
    listen 80;
    server_name yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    client_max_body_size 100M;  # Max file upload
    
    location / {
        proxy_pass http://django;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    
    location /static/ {
        alias /var/www/archive-pio/staticfiles/;
    }
    
    location /media/ {
        alias /var/www/archive-pio/media_files/;
    }
}
```

---

## Quick Reference

### Key File Locations

| File | Purpose |
|------|---------|
| `config/settings.py` | All Django settings |
| `config/urls.py` | Main URL routing |
| `requests_app/models.py` | Core data models |
| `requests_app/serializers.py` | DRF serializers |
| `requests_app/views.py` | API endpoints |
| `logs/utils.py` | Audit logging helper |
| `scripts/create_analytics_data.py` | Data generation |
| `archive-pio-frontend/src/services/api.js` | API client |
| `archive-pio-frontend/src/App.jsx` | Main router |

### Key Commands

```bash
# Django
python manage.py runserver           # Dev server
python manage.py makemigrations      # Create migrations
python manage.py migrate             # Apply migrations
python manage.py shell               # Interactive shell
python manage.py test                # Run tests
python manage.py createsuperuser     # Create admin user

# Frontend
npm run dev                           # Dev server
npm run build                         # Production build
npm run lint                          # Check linting
npm run preview                       # Preview build

# Data
python scripts/create_analytics_data.py  # Generate dummy data
python scripts/verify_dummy_disasters.py # Verify data

# Database
python manage.py dumpdata > backup.json  # Backup
python manage.py loaddata backup.json    # Restore
```

### API Base URLs

| Endpoint | Purpose |
|----------|---------|
| `/api/auth/` | Authentication |
| `/api/requests/` | Request CRUD |
| `/api/media/` | File management |
| `/api/announcements/` | Public announcements |
| `/api/audit-logs/` | Activity logs (admin) |
| `/api/dashboard/` | Analytics data |
| `/api/docs/` | API documentation (Swagger) |

---

## Glossary

- **Request**: Main entity representing a citizen's public information request
- **Requester**: The agency or citizen submitting a request
- **Event**: Status change in a request's lifecycle
- **MediaFile**: Uploaded file associated with a request
- **Barangay**: Smallest administrative division (60 in Gumaca, Quezon)
- **ActivityLog**: Audit trail of all system activities
- **JWT**: JSON Web Token for stateless authentication
- **Serializer**: DRF tool to convert Python objects to JSON
- **ViewSet**: DRF class combining CRUD endpoints
- **Permissions**: Rules defining who can access what

---

## Final Notes

- Always backup your database before major operations
- Test new features in development before pushing to production
- Monitor logs for errors and warnings
- Keep dependencies updated for security patches
- Document changes in commit messages
- Use feature branches for development
- Test API endpoints with tools like Postman or Insomnia

---

**Generated**: 2026-06-21  
**For**: Capstone Archive PIO Project  
**By**: AI Assistant

Happy coding! 🚀

# AI Agent Instructions - Archive PIO Capstone

This is a full-stack Django + React application for archiving and processing public information requests.

## Quick Project Facts

- **Backend**: Django 6.0 + Django REST Framework in `archive-pio/`
- **Frontend**: React 19 + Vite in `archive-pio-frontend/`
- **Auth**: JWT tokens (auto-refresh on 401)
- **Database**: SQLite (dev), can use PostgreSQL
- **API Docs**: Available at `/api/docs/` (Swagger UI via drf-spectacular)

## Getting Started

### Backend Setup
```bash
cd archive-pio
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

### Frontend Setup
```bash
cd archive-pio-frontend
npm install
npm run dev
```

## Core Architecture

### Backend Structure (Django Apps)
- **config/**: Global settings, CORS, URLs routing
- **users/**: User accounts, permissions, JWT auth
- **requests_app/**: Core model (Request, Requester, 9 request types)
- **dashboard/**: Analytics, disasters, accidents, heatmaps
- **announcements/**: Public announcements by department
- **media/**: File storage, retrieval, multipart handling
- **logs/**: Activity audit trails (all CRUD operations logged)
- **events/**: Request status events
- **notifications/**: Real-time notifications
- **scripts/**: Utility scripts for data generation and verification

### Frontend Structure (React Components)
```
src/
├── components/          # React components by feature
│   ├── Dashboard/      # Analytics dashboards
│   ├── Requests/       # Request management UI
│   ├── Admin/          # Admin panels
│   └── Common/         # Reusable UI components
├── services/           # API client (axios)
├── App.jsx            # Main router
└── index.css          # Styles
```

## Key Models & Relationships

**Primary Flow**: Requester → Request → Approval/Events → Media/Publications

### Core Models
- **Requester**: Agency/citizen metadata (name, email, barangay, location)
- **Request**: Main object (type, status, timestamps, geolocation)
- **Request Types**: Enum of 9 types (social_media, image_editing, etc.)
- **Event**: Status changes (pending→approved→published)
- **Media**: Uploaded files (type detection, size tracking)
- **ActivityLog**: Audit trail of all CRUD operations
- **Announcement**: Public info by department
- **DisasterReport**: Emergency data for analytics
- **AccidentReport**: Traffic/safety data for prediction

## Common Development Tasks

### Adding a New Request Type
1. Edit `requests_app/models.py` → add to `REQUEST_TYPE_CHOICES`
2. Create corresponding view in `requests_app/views.py`
3. Add frontend component in `archive-pio-frontend/src/components/Requests/`
4. Update router in `App.jsx`

### Creating a New Data Model
1. Create model in `<app_name>/models.py`
2. Create serializer in `<app_name>/serializers.py`
3. Create view in `<app_name>/views.py` (ModelViewSet recommended)
4. Register in `<app_name>/urls.py`
5. Include app URLs in `config/urls.py`

### Adding Analytics/Predictions
- Use `dashboard/models.py` for new data classes (DisasterReport, AccidentReport)
- Data generation script: `scripts/create_analytics_data.py`
- Query with Django ORM aggregation for summaries
- Frontend dashboards in `archive-pio-frontend/src/components/Dashboard/`

## API Patterns

### Authentication
- POST `/api/auth/login/` → returns `{access, refresh}`
- JWT included in headers: `Authorization: Bearer <token>`
- Auto-refresh on 401 (interceptor in frontend)

### Typical Endpoints
```
GET    /api/requests/              # List requests
POST   /api/requests/              # Create request
GET    /api/requests/{id}/         # Detail view
PATCH  /api/requests/{id}/         # Update
DELETE /api/requests/{id}/         # Delete
GET    /api/requests/{id}/events/  # Request's events
POST   /api/media/upload/          # File upload
GET    /api/dashboard/analytics/   # Analytics data
```

### Response Format
All responses follow DRF standard:
```json
{
  "count": 10,
  "next": "http://...",
  "results": [...]
}
```

## Frontend Conventions

### API Calls
Use `/services/api.js` (centralized axios instance with JWT handling)
```javascript
import api from '../services/api'
api.get('/requests/').then(res => console.log(res.data))
```

### Component Pattern
- Functional components with hooks
- Props destructuring
- Local state with `useState`
- Effects for data fetching with `useEffect`
- Example in `Requests/5videocoverage.jsx`

### Styling
- Component-level CSS files (e.g., `Component.jsx` + `Component.css`)
- CSS variables for theming
- Responsive design with media queries

## Permissions System

### User Roles
- **Anonymous**: Browse announcements, submit requests
- **Authenticated**: Manage own requests, view own data
- **Staff**: Approve/reject requests, create announcements
- **Admin**: Full access, view audit logs, manage users

### Permission Checks
- Implemented via `permissions.py` (IsOwnerOrReadOnly, IsStaff)
- Checked in view `permission_classes`
- Frontend checks `user.role` before rendering admin UI

## Logging & Audit Trail

**All CRUD operations are logged** via `logs.utils.log_action()`:
- Who performed the action
- What action (CREATE, UPDATE, DELETE, etc.)
- Which model and object ID
- Timestamp
- Accessible via `/api/audit-logs/` (admin only)

## Environment Variables

Backend (`archive-pio/.env` or settings.py):
- `DEBUG`: Set to False in production
- `SECRET_KEY`: Django secret
- `ALLOWED_HOSTS`: Comma-separated hosts
- `DATABASE_URL`: PostgreSQL connection string
- `CORS_ALLOWED_ORIGINS`: Frontend URL

Frontend (`archive-pio-frontend/.env`):
- `VITE_API_URL`: Backend URL (e.g., `http://localhost:8000`)

## Common Gotchas

1. **CORS Issues**: If frontend can't reach backend, check `CORS_ALLOWED_ORIGINS` in settings.py
2. **JWT Expired**: Frontend auto-refreshes on 401 via axios interceptor
3. **File Uploads**: Use multipart/form-data, not JSON
4. **Geolocation**: Falls back to hardcoded barangay coordinates if geocoding fails
5. **Database**: Run migrations after model changes: `python manage.py makemigrations && migrate`

## Quick Links

- [Full Architecture Guide](./ARCHITECTURE_GUIDE.md)
- [Quick Reference](./QUICK_REFERENCE.md)
- [Database Schema](./DATABASE_SCHEMA.md)
- [API Docs](http://localhost:8000/api/docs/) (when running backend)
- [Original README](./README.md)

## Testing & Data

### Generate Dummy Data
```bash
python scripts/create_analytics_data.py
```
Creates 391 disaster reports and 590 accident reports for prediction testing.

### Run Tests
```bash
python manage.py test
```

### Verify Data
```bash
python scripts/verify_dummy_disasters.py
python scripts/inspect_logs.py
```

## Deployment Checklist

- [ ] Set `DEBUG = False`
- [ ] Update `SECRET_KEY`
- [ ] Configure `ALLOWED_HOSTS`
- [ ] Use PostgreSQL instead of SQLite
- [ ] Set up proper CORS origins
- [ ] Enable HTTPS
- [ ] Run `python manage.py collectstatic`
- [ ] Set up proper logging/monitoring

---

**Last Updated**: 2026-06-21  
**Questions?** Check the documentation files above or explore the relevant source files directly.

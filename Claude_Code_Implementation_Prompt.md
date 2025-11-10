# Fleet Booking System - Claude Code Implementation Prompt

## Project Overview
I need you to build a Fleet Booking System prototype - a web application for managing vehicle fleets, drivers, maintenance schedules, and bookings with intelligent conflict detection.

## Complete Documentation
I have three detailed specification documents:
1. Fleet_Booking_Data_Model.md - Database schema, relationships, queries
2. Fleet_Booking_Additional_Requirements.md - Functional specs, validation, testing
3. Fleet_Booking_Complete_Summary.md - Executive overview and design decisions

**Please read all three documents carefully before starting implementation.**

## Technology Stack

### Frontend
- React 18+ with TypeScript
- Ant Design (antd) for UI components
- React Query (TanStack Query) for data fetching and caching
- React Router for navigation
- AG Grid Community for bulk upload data grids
- SheetJS (xlsx) for Excel file parsing
- Papa Parse for CSV parsing
- react-dropzone for file uploads
- Axios for API calls
- date-fns for date manipulation (timezone-aware)

### Backend
- Node.js with TypeScript
- NestJS framework (preferred for structure)
- PostgreSQL database with TIMESTAMPTZ fields
- Prisma ORM
- node-cron for scheduled jobs
- class-validator for request validation
- Express middleware for error handling

### Development Tools
- ESLint + Prettier for code formatting
- Jest for unit and integration tests
- Playwright for E2E tests (optional but recommended)
- Docker for PostgreSQL (local development)

## Project Structure
```
fleet-booking-system/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── vehicles/
│   │   │   ├── drivers/
│   │   │   ├── maintenance/
│   │   │   ├── bookings/
│   │   │   └── dashboard/
│   │   ├── common/
│   │   │   ├── filters/
│   │   │   ├── pipes/
│   │   │   └── interceptors/
│   │   ├── database/
│   │   │   └── prisma/
│   │   ├── jobs/
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── test/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── vehicles/
│   │   │   ├── drivers/
│   │   │   ├── maintenance/
│   │   │   ├── bookings/
│   │   │   ├── dashboard/
│   │   │   └── common/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── App.tsx
│   ├── public/
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Implementation Priority

### Phase 1: Foundation (Start Here)
1. **Project Setup**
   - Initialize NestJS backend with TypeScript
   - Initialize React frontend with TypeScript and Vite
   - Set up Docker Compose for PostgreSQL
   - Configure Prisma with the provided schema
   - Set up ESLint and Prettier

2. **Database Setup**
   - Implement the complete Prisma schema from Fleet_Booking_Data_Model.md
   - Create initial migration
   - Create seed script with dummy data (10 vehicles, 15 drivers, 5 maintenance, 20 bookings)
   - Run migrations and seed

3. **Backend Core Infrastructure**
   - Set up NestJS modules for vehicles, drivers, maintenance, bookings, dashboard
   - Create DTOs with class-validator decorators
   - Set up global exception filter
   - Set up response interceptor for consistent API responses
   - Configure CORS for frontend

### Phase 2: Core Entities (Build in Order)

#### 2.1 Vehicles Module
- **API Endpoints:**
  - GET /api/vehicles (list with search, filter, pagination)
  - POST /api/vehicles (create with validation)
  - GET /api/vehicles/:id (get one)
  - PATCH /api/vehicles/:id (update)
  - DELETE /api/vehicles/:id (with booking check)
  - POST /api/vehicles/bulk (bulk import)

- **Frontend Components:**
  - VehicleList with search bar and status filter
  - VehicleForm for create/edit with all validations
  - VehicleBulkUpload with AG Grid, CSV/XLSX support
  - Toast notifications for success/error

- **Validation Rules:**
  - License plate: max 20 chars, alphanumeric + hyphens, unique
  - VIN: exactly 17 chars, no I/O/Q, unique
  - Year: between 1900 and current_year + 1
  - Refer to validation section in Additional_Requirements.md

#### 2.2 Drivers Module
- **API Endpoints:**
  - GET /api/drivers (list with search, filter, pagination)
  - POST /api/drivers (create with validation)
  - GET /api/drivers/:id (get one)
  - PATCH /api/drivers/:id (update)
  - DELETE /api/drivers/:id (with booking check)
  - POST /api/drivers/bulk (bulk import)

- **Frontend Components:**
  - DriverList with search bar and status filter
  - DriverForm for create/edit
  - DriverBulkUpload

- **Validation Rules:**
  - Email: valid format, unique
  - Phone: optional, format validation
  - Names: letters and spaces only
  - Refer to validation section in Additional_Requirements.md

#### 2.3 Maintenance Module
- **API Endpoints:**
  - GET /api/maintenance (list with search, filter, pagination)
  - POST /api/maintenance (create with priority logic)
  - GET /api/maintenance/:id (get one)
  - PATCH /api/maintenance/:id (update/reschedule with conflict check)
  - DELETE /api/maintenance/:id

- **Priority Logic (CRITICAL):**
  - Scheduled maintenance: Check for booking conflicts, BLOCK if conflicts exist
  - Emergency maintenance: Allow creation, AUTO-FLAG conflicting bookings as 'attention_required'
  - Implement as described in Additional_Requirements.md

- **Frontend Components:**
  - MaintenanceList with filters (status, priority, vehicle)
  - MaintenanceForm with priority selection
  - Conflict warning dialog for scheduled maintenance
  - Success warning for emergency maintenance showing flagged bookings

#### 2.4 Bookings Module
- **API Endpoints:**
  - GET /api/bookings (list with search, filter, pagination)
  - POST /api/bookings (create with triple conflict check)
  - GET /api/bookings/:id (get one)
  - PATCH /api/bookings/:id (update)
  - DELETE /api/bookings/:id
  - PATCH /api/bookings/:id/cancel (special cancellation endpoint)
  - GET /api/bookings/attention-required (for dashboard widget)

- **Conflict Detection (CRITICAL):**
  - Check 1: Vehicle not already booked during time window
  - Check 2: Driver not already assigned during time window
  - Check 3: Vehicle not in emergency maintenance during time window
  - Return detailed conflict information (which booking/maintenance conflicts)
  - Implement using queries from Fleet_Booking_Data_Model.md

- **Cancellation Logic (CRITICAL):**
  - If status = 'active': Set end_datetime = NOW(), status = 'completed'
  - If status = 'scheduled' or 'attention_required': Set status = 'cancelled'
  - Store cancellation_reason
  - Refer to Additional_Requirements.md for detailed logic

- **Frontend Components:**
  - BookingList with comprehensive filters (status, date range, vehicle, driver)
  - BookingForm with vehicle/driver dropdowns (active only)
  - Date/time pickers with 30-minute increments
  - Conflict modal showing all conflicts with details
  - Cancellation dialog with reason input

### Phase 3: Dashboard

#### 3.1 Dashboard API
- **Endpoints:**
  - GET /api/dashboard/kpis (all KPI metrics)
  - GET /api/dashboard/upcoming-bookings (next 24-48 hours)
  - GET /api/dashboard/vehicle-availability
  - GET /api/dashboard/booking-status-breakdown

- **Implement queries from Fleet_Booking_Data_Model.md**

#### 3.2 Dashboard Frontend
- **Components:**
  - DashboardLayout with manual refresh button
  - KPI Cards (4 cards: total vehicles, total drivers, bookings today, vehicles in maintenance)
  - AttentionRequiredWidget (prominent placement, shows bookings flagged by emergency maintenance)
  - UpcomingBookingsWidget (table format)
  - MaintenanceWidget (current + upcoming)
  - BookingStatusChart (donut chart using recharts)
  - VehicleAvailabilityWidget

- **Refresh Behavior:**
  - Manual refresh button only (no auto-polling)
  - Show loading state on all widgets during refresh
  - Success toast on refresh completion

### Phase 4: Status Automation

#### 4.1 Cron Job
- **Implement node-cron job running every 5 minutes:**
  1. Update scheduled → active (NOW >= start_datetime)
  2. Update active → completed (NOW >= end_datetime)
  3. Flag bookings with emergency maintenance conflicts
  4. Clear attention_required when conflicts resolve
  
- **Use queries from Fleet_Booking_Data_Model.md status management section**

### Phase 5: Testing

#### 5.1 Unit Tests
- Validation functions for all entities
- Conflict detection logic
- Status transition logic
- Cancellation logic

#### 5.2 Integration Tests
- API endpoint tests for CRUD operations
- Search and filter tests
- Conflict detection with database
- Bulk upload validation

#### 5.3 E2E Tests (Optional but Recommended)
- Create booking happy path
- Booking conflict detection
- Bulk upload CSV
- Cancel active booking
- Dashboard refresh

Refer to Testing Strategy section in Additional_Requirements.md for detailed test cases.

## Critical Implementation Requirements

### Timezone Handling
- **Storage:** All TIMESTAMPTZ fields store in UTC
- **API:** Accept and return ISO 8601 with timezone (e.g., "2025-01-15T10:30:00-08:00")
- **Frontend:** Display in user's browser timezone using date-fns or Intl
- **Cron:** Run all jobs in UTC
- **Date Pickers:** Send timezone-aware ISO strings to API

### Validation
- Implement all validation rules from Additional_Requirements.md
- Server-side validation using class-validator in NestJS
- Client-side validation with Ant Design form rules
- Display inline errors below fields
- Display conflict errors in modals with full details

### Error Handling
- Use consistent error response format:
  ```json
  {
    "success": false,
    "error": "Error message",
    "code": "ERROR_CODE",
    "fields": { "field_name": "error message" }  // for validation
  }
  ```
- Display errors as toasts (auto-dismiss) or inline (persistent)
- Conflict errors show in modal with list of conflicts

### Search & Filter
- All search and filter on backend (server-side)
- Use Prisma queries with proper indexing
- Support pagination (default 50, max 100 per page)
- Implement search logic from Additional_Requirements.md

### Bulk Upload
- Use AG Grid Community for data preview/editing
- Support CSV and XLSX via SheetJS and Papa Parse
- Row-level validation with error highlighting
- Downloadable error report for failed rows
- Success summary showing imported count

## Environment Variables

### Backend (.env)
```
DATABASE_URL="postgresql://user:password@localhost:5432/fleet_booking"
PORT=3000
NODE_ENV=development
```

### Frontend (.env)
```
VITE_API_BASE_URL=http://localhost:3000/api
```

## Docker Compose
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
      POSTGRES_DB: fleet_booking
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

## Specific Requests

1. **Follow the Prisma schema exactly** as provided in Fleet_Booking_Data_Model.md
2. **Implement maintenance priority logic correctly** - this is a key differentiator
3. **Use proper timezone handling** - TIMESTAMPTZ in DB, display in user timezone
4. **Create comprehensive seed data** - at least 10 vehicles, 15 drivers, 5 maintenance, 20 bookings with some conflicts
5. **Implement the "Attention Required" widget prominently** on dashboard
6. **Use Ant Design components consistently** - tables, forms, modals, buttons, date pickers
7. **Add proper TypeScript types** for all entities, DTOs, API responses
8. **Follow REST conventions** for API endpoints
9. **Add error boundaries** in React for graceful error handling
10. **Make the UI responsive** (mobile-friendly layout)

## Development Workflow

1. Start with backend setup and database migrations
2. Test API endpoints with Postman/Thunder Client before building frontend
3. Build frontend features after backend endpoints are working
4. Add validation on both client and server
5. Implement cron job after all CRUD is working
6. Add tests incrementally
7. Test timezone handling thoroughly

## Documentation to Generate

Please create:
1. **README.md** with setup instructions, environment variables, how to run
2. **API.md** documenting all endpoints with request/response examples
3. **TESTING.md** with instructions on running tests
4. **SEED_DATA.md** describing the dummy data structure

## Questions to Ask Me

If anything is unclear:
- Ask about business logic edge cases
- Confirm UI/UX decisions if not specified
- Clarify priority if time is limited
- Ask for feedback after each major feature

## Success Criteria

The prototype is successful if:
1. ✅ Users can create vehicles, drivers, maintenance, and bookings via UI
2. ✅ Conflict detection prevents invalid bookings
3. ✅ Emergency maintenance correctly flags bookings
4. ✅ Scheduled maintenance is blocked if bookings exist
5. ✅ Cancelling active bookings sets end time to NOW
6. ✅ Dashboard shows all KPIs and attention-required bookings
7. ✅ Bulk upload works for vehicles and drivers
8. ✅ Manual dashboard refresh updates all widgets
9. ✅ Cron job automatically updates booking statuses
10. ✅ All times display in user's timezone

## Let's Start!

Please begin by:
1. Reading all three specification documents
2. Setting up the project structure
3. Initializing the backend with NestJS and Prisma
4. Creating the database schema and running migrations
5. Building the vehicles module (backend + frontend) as a proof of concept

Once the vehicles module is working end-to-end, we'll proceed with drivers, maintenance, bookings, and dashboard in that order.

Let me know if you have any questions before starting!

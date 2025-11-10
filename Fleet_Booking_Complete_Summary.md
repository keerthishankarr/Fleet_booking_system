# Fleet Booking System - Complete Specification Summary

## Overview
This document provides a consolidated view of the complete Fleet Booking System specifications, incorporating all clarifications and requirements for the prototype.

---

## Document Structure

### 1. **Fleet_Booking_Data_Model.md** - Database & Architecture
Complete data model with:
- Entity Relationship Diagram (ERD)
- Detailed table schemas for Vehicle, Driver, Maintenance, Booking
- PostgreSQL schema with TIMESTAMPTZ for UTC storage
- Prisma ORM schema with all enums and relationships
- Foreign key relationships and cascade behaviors
- Conflict detection queries (SQL and Prisma examples)
- Dashboard KPI queries
- Status management logic with automatic updates
- Maintenance priority logic implementation

**Key Features:**
- UTC timezone storage (TIMESTAMPTZ)
- Maintenance priority system (scheduled vs emergency)
- Booking cancellation logic (active bookings → completed with NOW as end time)
- Comprehensive indexing strategy for performance

---

### 2. **Fleet_Booking_Additional_Requirements.md** - Detailed Specifications
Comprehensive functional requirements including:

#### Maintenance Priority Rules
- **Scheduled Maintenance**: Cannot conflict with existing bookings, validation blocks creation
- **Emergency Maintenance**: Takes priority, automatically flags conflicting bookings as `attention_required`
- Rescheduling logic with conflict detection

#### Booking Cancellation Logic
- Scheduled bookings → status = `cancelled`, end time unchanged
- Active bookings → status = `completed`, end time = NOW (UTC)
- Cannot cancel completed or already-cancelled bookings

#### Timezone Handling
- All datetimes stored in UTC (TIMESTAMPTZ)
- API accepts/returns ISO 8601 with timezone
- Frontend displays in user's browser timezone
- Cron jobs run in UTC

#### Search & Filter Specifications
Complete backend search/filter specs for:
- **Vehicles**: Search by plate, VIN, make, model; Filter by status, make, year range
- **Drivers**: Search by name, email, phone; Filter by status
- **Bookings**: Search by driver name, vehicle plate/model; Filter by status, date range, vehicle, driver
- **Maintenance**: Search by vehicle, type; Filter by status, priority, vehicle, date range
- Pagination standard (50 per page, max 100)

#### Form Validation Rules
Comprehensive validation for all entities:
- Field-level validations with regex patterns
- Error message catalog
- VIN validation (17 chars, no I/O/Q)
- Email format validation
- Date/time validation with 30-minute increments

#### Dashboard Specifications
- **KPI Cards**: Total vehicles, drivers, bookings today, vehicles in maintenance
- **Attention Required Widget**: Shows bookings flagged by emergency maintenance
- **Upcoming Bookings**: Next 24-48 hours
- **Manual Refresh**: Refresh button (no auto-polling for prototype)

#### Error Handling & Messages
- Validation errors (400)
- Conflict errors (409) with detailed conflict info
- Maintenance scheduling conflicts
- Business logic errors (422)
- Frontend error display patterns (toasts, inline, modals)

#### Testing Strategy
Detailed test specifications:
- **Unit Tests**: 80% coverage target, validation logic, conflict detection
- **Integration Tests**: API endpoints with database interactions
- **E2E Tests**: Critical user paths (create booking, detect conflicts, bulk upload, cancel booking, dashboard refresh)
- Test data management strategy
- CI/CD pipeline test execution order

#### API Specifications
RESTful endpoint summary:
- CRUD endpoints for vehicles, drivers, bookings, maintenance
- Special endpoints: `/api/bookings/:id/cancel`, `/api/bookings/attention-required`
- Dashboard endpoints: `/api/dashboard/kpis`, `/api/dashboard/upcoming-bookings`

---

## Key Design Decisions

### 1. Maintenance Priority System
**Decision**: Two-tier priority system
- **Scheduled maintenance** (lower priority): Blocked by existing bookings
- **Emergency maintenance** (higher priority): Automatically flags conflicting bookings

**Rationale**: Real-world fleet operations need flexibility for emergencies while preventing routine maintenance from disrupting scheduled operations.

### 2. Active Booking Cancellation Behavior
**Decision**: Cancelling an active booking sets end_datetime = NOW and status = completed

**Rationale**: 
- Maintains accurate vehicle usage history
- End time reflects actual usage duration
- Distinguishes early completion from never-started bookings (cancelled)

### 3. UTC Storage with Frontend Timezone Display
**Decision**: Store all datetimes in UTC, display in user's timezone

**Rationale**: 
- Standard best practice for multi-timezone applications
- Simplifies backend logic and calculations
- Future-proofs for multi-location fleet operations

### 4. Backend Server-Side Search & Filter
**Decision**: All search and filter operations performed on backend

**Rationale**:
- Better performance with large datasets
- Reduced payload sizes
- Consistent pagination
- Enables future caching strategies

### 5. Manual Dashboard Refresh
**Decision**: No auto-refresh, manual refresh button only

**Rationale**:
- Simplifies prototype implementation
- Reduces server load
- User controls when data updates occur
- Appropriate for prototype user feedback testing

---

## Critical Implementation Notes

### Conflict Detection
Must check THREE conditions before creating a booking:
1. Vehicle is not already booked during requested time
2. Driver is not already assigned to another booking during requested time
3. Vehicle is not in emergency maintenance during requested time

Scheduled maintenance should already be accounted for (cannot create scheduled maintenance if bookings exist).

### Status Update Cron Job
Run every 5 minutes to:
1. Activate scheduled bookings (NOW >= start_datetime)
2. Complete active bookings (NOW >= end_datetime)
3. Flag bookings conflicting with emergency maintenance
4. Clear attention_required when emergency maintenance resolves

### Bulk Upload Validation
Each row must pass:
- Field-level validation (format, length, required)
- Uniqueness checks (license plate, VIN, email)
- Row-level validation display with error highlighting

### Database Constraints
- CHECK constraints ensure end_datetime > start_datetime
- UNIQUE constraints on license_plate, VIN, email
- Foreign key RESTRICT prevents deletion of vehicles/drivers with active bookings
- Updated_at triggers automatically maintain timestamps

---

## Technology Stack Summary

**Frontend:**
- React
- Ant Design components
- React Query for data fetching
- AG Grid Community (bulk upload)
- SheetJS (XLSX parsing)
- Papa Parse (CSV parsing)

**Backend:**
- Node.js (Express or NestJS)
- PostgreSQL with TIMESTAMPTZ
- Prisma ORM
- node-cron (scheduled jobs)

**Testing:**
- Jest (unit/integration tests)
- Playwright or Cypress (E2E tests)
- Istanbul (coverage reports)

---

## Prototype Scope Reminders

**In Scope:**
- Core CRUD for vehicles, drivers, bookings, maintenance
- Conflict detection and validation
- Dashboard with KPIs and attention widget
- Bulk upload (CSV/XLSX/paste)
- Manual refresh
- UTC storage with timezone display

**Out of Scope:**
- RBAC / user authentication
- Email/SMS notifications
- Calendar sync integrations
- Audit logs
- Accessibility compliance (WCAG)
- Real-time updates / WebSockets
- Mobile-specific optimizations
- Recurring maintenance schedules
- Multi-tenant architecture

---

## Next Steps for Implementation

1. **Set up project structure**
   - Initialize React frontend with Ant Design
   - Set up Node.js backend with Express/NestJS
   - Configure PostgreSQL database

2. **Implement data layer**
   - Run Prisma migrations from schema
   - Create seed data scripts
   - Test database connectivity

3. **Build core entities (in order)**
   - Vehicles (CRUD + bulk upload)
   - Drivers (CRUD + bulk upload)
   - Maintenance (CRUD with priority logic)
   - Bookings (CRUD with conflict detection)

4. **Implement conflict detection**
   - Vehicle booking conflicts
   - Driver booking conflicts
   - Maintenance priority logic
   - Emergency maintenance auto-flagging

5. **Build dashboard**
   - KPI cards
   - Attention required widget
   - Upcoming bookings
   - Vehicle availability
   - Refresh button

6. **Add status automation**
   - Cron job for automatic status updates
   - Manual cancellation endpoints
   - Status transition validation

7. **Testing**
   - Unit tests for validation/conflict logic
   - Integration tests for API endpoints
   - E2E tests for critical paths

8. **User acceptance testing**
   - Gather customer feedback
   - Iterate on UX
   - Validate business logic

---

## Related Documents

1. **Fleet_Booking_Prototype_PRD.docx** - Original product requirements (user-uploaded)
2. **Fleet_Booking_Data_Model.md** - Complete database schema and relationships
3. **Fleet_Booking_Additional_Requirements.md** - Detailed functional specifications

---

## Contact & Feedback

This prototype is designed for customer feedback. Key areas to validate:
- Is the booking workflow intuitive?
- Are conflict messages clear and helpful?
- Does the maintenance priority system make sense?
- Is the dashboard information sufficient for fleet managers?
- Are there critical missing features for your use case?

All documentation is versioned and can be updated based on feedback cycles.

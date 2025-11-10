# Fleet Booking System - Additional Requirements

## Table of Contents
1. [Maintenance Priority Rules](#maintenance-priority-rules)
2. [Booking Cancellation Logic](#booking-cancellation-logic)
3. [Timezone Handling](#timezone-handling)
4. [Search & Filter Specifications](#search--filter-specifications)
5. [Form Validation Rules](#form-validation-rules)
6. [Dashboard Specifications](#dashboard-specifications)
7. [Error Handling & Messages](#error-handling--messages)
8. [Testing Strategy](#testing-strategy)
9. [API Specifications](#api-specifications)

---

## Maintenance Priority Rules

### Priority Types

**1. Scheduled Maintenance** (`priority = 'scheduled'`)
- Lower priority than bookings
- Cannot be created/rescheduled if active bookings exist during the time window
- Validation prevents scheduled maintenance from conflicting with bookings
- Used for routine, planned maintenance (oil changes, inspections, tire rotation)

**2. Emergency/Unplanned Maintenance** (`priority = 'emergency'`)
- Higher priority than bookings
- Can be created even if bookings exist during the time window
- Automatically flags conflicting bookings as `attention_required`
- Used for breakdowns, accidents, urgent repairs

### Conflict Resolution Flow

#### Creating Scheduled Maintenance
```
User creates scheduled maintenance
    ↓
System checks for booking conflicts
    ↓
If conflicts exist:
    → Block creation
    → Show error: "Cannot schedule maintenance. Vehicle has bookings during this period."
    → Display list of conflicting bookings with details
    ↓
If no conflicts:
    → Create maintenance
    → Success message
```

#### Creating Emergency Maintenance
```
User creates emergency maintenance with priority = 'emergency'
    ↓
System checks for booking conflicts
    ↓
If conflicts exist:
    → Create maintenance anyway
    → Flag all conflicting bookings as 'attention_required'
    → Show warning: "3 bookings have been flagged for attention due to emergency maintenance."
    ↓
Success message
```

#### Rescheduling Maintenance
```
User updates maintenance start/end times
    ↓
System checks priority type
    ↓
If priority = 'scheduled':
    → Check for booking conflicts at NEW time window
    → If conflicts exist: Block update + show error
    → If no conflicts: Update + success
    ↓
If priority = 'emergency':
    → Allow update
    → Check for booking conflicts at NEW time window
    → If conflicts exist: Flag bookings as 'attention_required'
    → Success with warning
```

### Query: Check Maintenance Scheduling Conflicts

```sql
-- For scheduled maintenance, check if bookings exist during proposed window
SELECT 
  b.id,
  b.start_datetime,
  b.end_datetime,
  b.status,
  d.first_name || ' ' || d.last_name AS driver_name,
  v.license_plate
FROM booking b
JOIN driver d ON b.driver_id = d.id
JOIN vehicle v ON b.vehicle_id = v.id
WHERE b.vehicle_id = $1  -- Target vehicle
  AND b.status IN ('scheduled', 'active')
  AND (
    -- Overlap detection
    (b.start_datetime < $3 AND b.end_datetime > $2)  -- $2 = new_start, $3 = new_end
  )
  AND b.id != $4;  -- Exclude self if updating booking

-- If this query returns rows, block scheduled maintenance creation
```

---

## Booking Cancellation Logic

### Cancellation Rules by Status

| Current Status | Can Cancel? | Result | End Time Behavior |
|----------------|-------------|--------|-------------------|
| scheduled | ✅ Yes | Status → `cancelled` | Unchanged |
| active | ✅ Yes | Status → `completed` | Set to NOW() |
| completed | ❌ No | N/A | N/A |
| attention_required | ✅ Yes | Status → `cancelled` | Unchanged |
| cancelled | ❌ No | N/A | N/A |

### Cancellation Flow Diagram

```
User clicks "Cancel Booking"
    ↓
System checks current status
    ↓
If status = 'scheduled' or 'attention_required':
    → Status = 'cancelled'
    → End datetime unchanged
    → Prompt for cancellation_reason (optional)
    ↓
If status = 'active':
    → Status = 'completed'
    → End datetime = NOW()
    → Prompt for cancellation_reason (optional)
    ↓
If status = 'completed' or 'cancelled':
    → Block action
    → Show error: "Cannot cancel a {status} booking."
    ↓
Success: "Booking cancelled successfully."
```

### API Endpoint: Cancel Booking

```typescript
// PATCH /api/bookings/:id/cancel
{
  "cancellation_reason": "Driver unavailable due to illness"  // Optional
}

// Response on success
{
  "success": true,
  "booking": {
    "id": "uuid",
    "status": "completed",  // or "cancelled"
    "end_datetime": "2025-01-15T14:30:00Z",  // NOW if was active
    "cancellation_reason": "Driver unavailable due to illness"
  }
}

// Response on error (already cancelled/completed)
{
  "success": false,
  "error": "Cannot cancel a completed booking",
  "code": "INVALID_STATUS"
}
```

---

## Timezone Handling

### Storage Strategy
- **Database:** All TIMESTAMPTZ fields store in UTC
- **API:** Accepts and returns ISO 8601 with timezone (e.g., `2025-01-15T10:30:00-08:00`)
- **Frontend:** Converts to user's browser timezone for display
- **Cron Jobs:** Run in UTC

### Implementation Details

**Backend (Node.js):**
```javascript
// Store as UTC in database
const booking = await prisma.booking.create({
  data: {
    start_datetime: new Date('2025-01-15T10:30:00-08:00'), // Auto converts to UTC
    end_datetime: new Date('2025-01-15T14:30:00-08:00')
  }
});

// PostgreSQL stores as: '2025-01-15T18:30:00Z' (UTC)
```

**Frontend (React):**
```javascript
// Display in user's local timezone
const localTime = new Date(booking.start_datetime).toLocaleString('en-US', {
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  dateStyle: 'medium',
  timeStyle: 'short'
});

// User in PST sees: "Jan 15, 2025, 10:30 AM"
// User in EST sees: "Jan 15, 2025, 1:30 PM"
```

**Date Picker Component:**
```javascript
// User selects: "Jan 15, 2025, 10:30 AM" in their local timezone
// Component converts to ISO 8601 with timezone before sending to API
const isoString = selectedDate.toISOString(); // "2025-01-15T18:30:00.000Z"
```

### User-Facing Time Display Format
- **Long format:** "Monday, January 15, 2025 at 10:30 AM PST"
- **Short format:** "Jan 15, 2025, 10:30 AM"
- **Table format:** "01/15/25 10:30 AM"

---

## Search & Filter Specifications

### Vehicle Search & Filter

#### Search (Backend - Server-Side)
**Endpoint:** `GET /api/vehicles?search={query}`

**Searchable Fields:**
- `license_plate` (case-insensitive, partial match)
- `vin` (case-insensitive, partial match)
- `make` (case-insensitive, partial match)
- `model` (case-insensitive, partial match)

**Search Logic:** OR operation across all searchable fields

**Example SQL:**
```sql
SELECT * FROM vehicle
WHERE (
  LOWER(license_plate) LIKE LOWER('%' || $1 || '%')
  OR LOWER(vin) LIKE LOWER('%' || $1 || '%')
  OR LOWER(make) LIKE LOWER('%' || $1 || '%')
  OR LOWER(model) LIKE LOWER('%' || $1 || '%')
)
AND status = 'active'  -- If filtered by status
ORDER BY license_plate ASC
LIMIT 50 OFFSET 0;
```

#### Filters (Backend - Server-Side)
| Filter | Values | Backend Implementation |
|--------|--------|------------------------|
| Status | active, inactive, all (default) | `WHERE status = $1` or no WHERE if "all" |
| Make | Dynamic list from DB | `WHERE make = $1` |
| Year | Range (e.g., 2020-2024) | `WHERE year BETWEEN $1 AND $2` |

**Example API Call:**
```
GET /api/vehicles?search=toyota&status=active&year_min=2020&year_max=2023&page=1&limit=50
```

---

### Driver Search & Filter

#### Search (Backend - Server-Side)
**Endpoint:** `GET /api/drivers?search={query}`

**Searchable Fields:**
- `first_name` (case-insensitive, partial match)
- `last_name` (case-insensitive, partial match)
- `email` (case-insensitive, partial match)
- `phone` (exact or partial match)

**Search Logic:** OR operation across all fields

**Example Prisma Query:**
```typescript
const drivers = await prisma.driver.findMany({
  where: {
    OR: [
      { firstName: { contains: query, mode: 'insensitive' } },
      { lastName: { contains: query, mode: 'insensitive' } },
      { email: { contains: query, mode: 'insensitive' } },
      { phone: { contains: query } }
    ],
    status: status || undefined  // Optional filter
  },
  orderBy: { lastName: 'asc' },
  skip: (page - 1) * limit,
  take: limit
});
```

#### Filters
| Filter | Values | Backend Implementation |
|--------|--------|------------------------|
| Status | active, inactive, all (default) | `WHERE status = $1` |

---

### Booking Search & Filter

#### Search (Backend - Server-Side)
**Endpoint:** `GET /api/bookings?search={query}`

**Searchable Fields:**
- Driver name (`driver.first_name` + `driver.last_name`)
- Vehicle license plate (`vehicle.license_plate`)
- Vehicle make/model (`vehicle.make` + `vehicle.model`)

**Search requires JOIN:**
```sql
SELECT b.*, 
  d.first_name || ' ' || d.last_name AS driver_name,
  v.license_plate,
  v.make || ' ' || v.model AS vehicle_name
FROM booking b
JOIN driver d ON b.driver_id = d.id
JOIN vehicle v ON b.vehicle_id = v.id
WHERE (
  LOWER(d.first_name || ' ' || d.last_name) LIKE LOWER('%' || $1 || '%')
  OR LOWER(v.license_plate) LIKE LOWER('%' || $1 || '%')
  OR LOWER(v.make || ' ' || v.model) LIKE LOWER('%' || $1 || '%')
)
ORDER BY b.start_datetime DESC;
```

#### Filters
| Filter | Values | Backend Implementation |
|--------|--------|------------------------|
| Status | scheduled, active, completed, attention_required, cancelled, all | `WHERE status = $1` |
| Date Range | start_date, end_date | `WHERE start_datetime >= $1 AND end_datetime <= $2` |
| Vehicle | vehicle_id | `WHERE vehicle_id = $1` |
| Driver | driver_id | `WHERE driver_id = $1` |

**Example API Call:**
```
GET /api/bookings?status=attention_required&start_date=2025-01-01&end_date=2025-01-31&page=1&limit=50
```

---

### Maintenance Search & Filter

#### Search
**Searchable Fields:**
- Vehicle license plate (`vehicle.license_plate`)
- Maintenance type (`maintenance_type`)

#### Filters
| Filter | Values | Backend Implementation |
|--------|--------|------------------------|
| Status | scheduled, in_progress, completed, cancelled | `WHERE status = $1` |
| Priority | scheduled, emergency | `WHERE priority = $1` |
| Vehicle | vehicle_id | `WHERE vehicle_id = $1` |
| Date Range | start_date, end_date | `WHERE start_datetime >= $1 AND end_datetime <= $2` |

---

### Pagination Standard (All Endpoints)

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 50, max: 100)

**Response Format:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 237,
    "total_pages": 5,
    "has_next": true,
    "has_prev": false
  }
}
```

---

## Form Validation Rules

### Vehicle Form Validation

| Field | Type | Required | Validation Rules | Error Messages |
|-------|------|----------|------------------|----------------|
| license_plate | String | ✅ Yes | Max 20 chars, alphanumeric with hyphens, unique | "License plate is required"<br>"License plate already exists"<br>"License plate can only contain letters, numbers, and hyphens" |
| vin | String | ✅ Yes | Exactly 17 chars, alphanumeric (no I, O, Q), unique | "VIN is required"<br>"VIN must be exactly 17 characters"<br>"VIN already exists"<br>"VIN contains invalid characters (I, O, Q not allowed)" |
| make | String | ✅ Yes | Max 50 chars, letters and spaces only | "Make is required"<br>"Make can only contain letters and spaces" |
| model | String | ✅ Yes | Max 50 chars | "Model is required" |
| year | Integer | ✅ Yes | Between 1900 and current_year + 1 | "Year is required"<br>"Year must be between 1900 and 2026" |
| color | String | ❌ No | Max 30 chars, letters only | "Color can only contain letters" |
| status | Enum | ✅ Yes | 'active' or 'inactive' | "Status must be active or inactive" |

**Validation Logic:**
```javascript
// VIN validation regex
const VIN_REGEX = /^[A-HJ-NPR-Z0-9]{17}$/;

// License plate validation
const LICENSE_PLATE_REGEX = /^[A-Z0-9-]{1,20}$/i;

// Validation function
function validateVehicle(data) {
  const errors = {};
  
  if (!data.license_plate) {
    errors.license_plate = "License plate is required";
  } else if (!LICENSE_PLATE_REGEX.test(data.license_plate)) {
    errors.license_plate = "License plate can only contain letters, numbers, and hyphens";
  }
  
  if (!data.vin) {
    errors.vin = "VIN is required";
  } else if (!VIN_REGEX.test(data.vin)) {
    errors.vin = "VIN must be exactly 17 alphanumeric characters (no I, O, Q)";
  }
  
  if (!data.make) {
    errors.make = "Make is required";
  }
  
  if (!data.model) {
    errors.model = "Model is required";
  }
  
  const currentYear = new Date().getFullYear();
  if (!data.year) {
    errors.year = "Year is required";
  } else if (data.year < 1900 || data.year > currentYear + 1) {
    errors.year = `Year must be between 1900 and ${currentYear + 1}`;
  }
  
  return errors;
}
```

---

### Driver Form Validation

| Field | Type | Required | Validation Rules | Error Messages |
|-------|------|----------|------------------|----------------|
| first_name | String | ✅ Yes | Max 50 chars, letters and spaces only | "First name is required"<br>"First name can only contain letters and spaces" |
| last_name | String | ✅ Yes | Max 50 chars, letters and spaces only | "Last name is required"<br>"Last name can only contain letters and spaces" |
| email | String | ✅ Yes | Valid email format, max 100 chars, unique | "Email is required"<br>"Invalid email format"<br>"Email already exists" |
| phone | String | ❌ No | Max 20 chars, digits and special chars (+, -, (), space) | "Invalid phone number format" |
| address | String | ❌ No | Max 500 chars | "Address too long (max 500 characters)" |
| status | Enum | ✅ Yes | 'active' or 'inactive' | "Status must be active or inactive" |

**Validation Logic:**
```javascript
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]{0,20}$/;
const NAME_REGEX = /^[a-zA-Z\s]{1,50}$/;

function validateDriver(data) {
  const errors = {};
  
  if (!data.first_name) {
    errors.first_name = "First name is required";
  } else if (!NAME_REGEX.test(data.first_name)) {
    errors.first_name = "First name can only contain letters and spaces";
  }
  
  if (!data.last_name) {
    errors.last_name = "Last name is required";
  } else if (!NAME_REGEX.test(data.last_name)) {
    errors.last_name = "Last name can only contain letters and spaces";
  }
  
  if (!data.email) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = "Invalid email format";
  }
  
  if (data.phone && !PHONE_REGEX.test(data.phone)) {
    errors.phone = "Invalid phone number format";
  }
  
  return errors;
}
```

---

### Booking Form Validation

| Field | Type | Required | Validation Rules | Error Messages |
|-------|------|----------|------------------|----------------|
| vehicle_id | UUID | ✅ Yes | Must exist, must be active | "Vehicle is required"<br>"Selected vehicle is inactive" |
| driver_id | UUID | ✅ Yes | Must exist, must be active | "Driver is required"<br>"Selected driver is inactive" |
| start_datetime | DateTime | ✅ Yes | Must be in future (for new), ISO 8601 format | "Start date/time is required"<br>"Start date/time must be in the future"<br>"Invalid date format" |
| end_datetime | DateTime | ✅ Yes | Must be after start_datetime, 30-min increments | "End date/time is required"<br>"End must be after start"<br>"Time must be in 30-minute increments" |

**Validation Logic:**
```javascript
function validateBooking(data, isUpdate = false) {
  const errors = {};
  
  if (!data.vehicle_id) {
    errors.vehicle_id = "Vehicle is required";
  }
  
  if (!data.driver_id) {
    errors.driver_id = "Driver is required";
  }
  
  if (!data.start_datetime) {
    errors.start_datetime = "Start date/time is required";
  } else {
    const start = new Date(data.start_datetime);
    if (isNaN(start.getTime())) {
      errors.start_datetime = "Invalid date format";
    } else if (!isUpdate && start < new Date()) {
      errors.start_datetime = "Start date/time must be in the future";
    }
  }
  
  if (!data.end_datetime) {
    errors.end_datetime = "End date/time is required";
  } else {
    const start = new Date(data.start_datetime);
    const end = new Date(data.end_datetime);
    if (isNaN(end.getTime())) {
      errors.end_datetime = "Invalid date format";
    } else if (end <= start) {
      errors.end_datetime = "End date/time must be after start";
    }
  }
  
  return errors;
}
```

**30-Minute Increment Validation:**
```javascript
function validateTimeIncrement(datetime) {
  const date = new Date(datetime);
  const minutes = date.getMinutes();
  return minutes === 0 || minutes === 30;
}

// In date picker component:
// Restrict selection to :00 and :30 minute marks
```

---

### Maintenance Form Validation

| Field | Type | Required | Validation Rules | Error Messages |
|-------|------|----------|------------------|----------------|
| vehicle_id | UUID | ✅ Yes | Must exist | "Vehicle is required" |
| maintenance_type | String | ✅ Yes | Max 50 chars | "Maintenance type is required" |
| priority | Enum | ✅ Yes | 'scheduled' or 'emergency' | "Priority is required" |
| description | String | ❌ No | Max 500 chars | "Description too long (max 500 characters)" |
| start_datetime | DateTime | ✅ Yes | ISO 8601 format | "Start date/time is required"<br>"Invalid date format" |
| end_datetime | DateTime | ✅ Yes | Must be after start_datetime | "End date/time is required"<br>"End must be after start" |

---

## Dashboard Specifications

### Widget: Bookings Requiring Attention

**Purpose:** Display all bookings with status = 'attention_required' to alert users about conflicts

**Location:** Prominent position on dashboard (top section)

**Data Query:**
```sql
SELECT 
  b.id,
  b.start_datetime,
  b.end_datetime,
  b.status,
  d.first_name || ' ' || d.last_name AS driver_name,
  v.license_plate,
  v.make || ' ' || v.model AS vehicle_name,
  m.maintenance_type,
  m.priority AS maintenance_priority,
  m.start_datetime AS maintenance_start,
  m.end_datetime AS maintenance_end
FROM booking b
JOIN driver d ON b.driver_id = d.id
JOIN vehicle v ON b.vehicle_id = v.id
LEFT JOIN maintenance m ON (
  m.vehicle_id = b.vehicle_id
  AND m.status IN ('scheduled', 'in_progress')
  AND m.start_datetime < b.end_datetime
  AND m.end_datetime > b.start_datetime
)
WHERE b.status = 'attention_required'
ORDER BY b.start_datetime ASC;
```

**Widget UI:**
```
┌─────────────────────────────────────────────────────────────────┐
│ ⚠️  Bookings Requiring Attention (3)                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ 🚗 ABC-123 Toyota Camry                                         │
│ 👤 Driver: John Doe                                             │
│ 📅 Jan 15, 2025, 10:00 AM - 2:00 PM                            │
│ ⚠️  Reason: Emergency maintenance scheduled                     │
│    Maintenance: Engine Repair (Jan 15, 9:00 AM - 5:00 PM)      │
│ [View Details] [Cancel Booking] [Contact Driver]               │
│                                                                 │
│ ─────────────────────────────────────────────────────────────   │
│                                                                 │
│ 🚗 XYZ-789 Honda Accord                                         │
│ 👤 Driver: Jane Smith                                           │
│ 📅 Jan 16, 2025, 8:00 AM - 12:00 PM                            │
│ ⚠️  Reason: Emergency maintenance scheduled                     │
│    Maintenance: Brake Replacement (Jan 16, 7:00 AM - 1:00 PM)  │
│ [View Details] [Cancel Booking] [Contact Driver]               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Widget Behavior:**
- Shows all bookings with `status = 'attention_required'`
- Displays reason for attention (linked maintenance details)
- Provides quick actions: View Details, Cancel Booking, Contact Driver
- Auto-updates when user clicks manual refresh button
- If no bookings requiring attention: Show "✅ No bookings require attention"

---

### Dashboard Refresh Strategy

**Approach:** Manual refresh only (for prototype simplicity)

**Implementation:**
- Refresh button in top-right corner of dashboard
- Button label: "🔄 Refresh Dashboard"
- On click:
  - Show loading spinner on all widgets
  - Fetch fresh data for all dashboard queries
  - Update all KPIs and widgets
  - Show success toast: "Dashboard refreshed"

**No Auto-Refresh:**
- No polling intervals
- No WebSocket connections
- No real-time updates
- Data only updates when user clicks refresh button

---

## Error Handling & Messages

### Error Categories & Response Format

#### 1. Validation Errors (400 Bad Request)
```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "fields": {
    "license_plate": "License plate already exists",
    "vin": "VIN must be exactly 17 characters"
  }
}
```

#### 2. Conflict Errors (409 Conflict)
```json
{
  "success": false,
  "error": "Booking conflict detected",
  "code": "BOOKING_CONFLICT",
  "conflicts": [
    {
      "type": "vehicle_booking",
      "message": "Vehicle ABC-123 is already booked from 10:00 AM - 2:00 PM on Jan 15",
      "conflicting_booking": {
        "id": "uuid",
        "driver_name": "John Doe",
        "start_datetime": "2025-01-15T10:00:00Z",
        "end_datetime": "2025-01-15T14:00:00Z"
      }
    }
  ]
}
```

#### 3. Maintenance Conflict (for scheduled maintenance)
```json
{
  "success": false,
  "error": "Cannot schedule maintenance during active bookings",
  "code": "MAINTENANCE_CONFLICT",
  "conflicts": [
    {
      "booking_id": "uuid",
      "driver_name": "Jane Smith",
      "start_datetime": "2025-01-15T10:00:00Z",
      "end_datetime": "2025-01-15T14:00:00Z"
    }
  ]
}
```

#### 4. Not Found Errors (404)
```json
{
  "success": false,
  "error": "Vehicle not found",
  "code": "NOT_FOUND"
}
```

#### 5. Business Logic Errors (422 Unprocessable Entity)
```json
{
  "success": false,
  "error": "Cannot cancel a completed booking",
  "code": "INVALID_STATUS"
}
```

### Frontend Error Display

**Toast Notifications (Temporary):**
- Success: Green toast, 3 seconds
- Warning: Yellow toast, 5 seconds
- Error: Red toast, 7 seconds

**Inline Errors (Persistent):**
- Display below/beside form fields
- Red text with icon
- Remains until field is corrected

**Conflict Dialog (Modal):**
```
┌───────────────────────────────────────────────────┐
│ ⚠️  Booking Conflict                              │
├───────────────────────────────────────────────────┤
│                                                   │
│ Cannot create booking. Conflicts detected:        │
│                                                   │
│ 1. Vehicle ABC-123 is already booked              │
│    • Driver: John Doe                             │
│    • Time: Jan 15, 2025, 10:00 AM - 2:00 PM      │
│                                                   │
│ 2. Vehicle ABC-123 is in maintenance              │
│    • Type: Engine Repair                          │
│    • Time: Jan 15, 2025, 9:00 AM - 5:00 PM       │
│                                                   │
│              [Go Back]  [Choose Different Time]   │
└───────────────────────────────────────────────────┘
```

---

## Testing Strategy

### 1. Unit Tests

**Coverage Target:** 80% code coverage

**Priority Areas:**
- Validation functions
- Conflict detection logic
- Status transition logic
- Timezone conversions

**Example Test Cases:**

**Booking Validation:**
```javascript
describe('Booking Validation', () => {
  test('should reject booking with end before start', () => {
    const booking = {
      start_datetime: '2025-01-15T14:00:00Z',
      end_datetime: '2025-01-15T10:00:00Z'
    };
    const errors = validateBooking(booking);
    expect(errors.end_datetime).toBe('End date/time must be after start');
  });
  
  test('should reject booking in the past', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const booking = {
      start_datetime: yesterday.toISOString(),
      end_datetime: new Date().toISOString()
    };
    const errors = validateBooking(booking);
    expect(errors.start_datetime).toContain('must be in the future');
  });
});
```

**Conflict Detection:**
```javascript
describe('Booking Conflicts', () => {
  test('should detect overlapping vehicle bookings', async () => {
    // Existing booking: Jan 15, 10:00 AM - 2:00 PM
    // New booking: Jan 15, 1:00 PM - 3:00 PM
    const conflicts = await checkVehicleConflicts(
      vehicleId,
      '2025-01-15T13:00:00Z',
      '2025-01-15T15:00:00Z'
    );
    expect(conflicts.length).toBeGreaterThan(0);
  });
  
  test('should not detect conflict for adjacent bookings', async () => {
    // Existing booking: Jan 15, 10:00 AM - 2:00 PM
    // New booking: Jan 15, 2:00 PM - 4:00 PM
    const conflicts = await checkVehicleConflicts(
      vehicleId,
      '2025-01-15T14:00:00Z',
      '2025-01-15T16:00:00Z'
    );
    expect(conflicts.length).toBe(0);
  });
});
```

**Maintenance Priority Logic:**
```javascript
describe('Maintenance Priority', () => {
  test('scheduled maintenance should block if bookings exist', async () => {
    // Create booking first
    await createBooking(vehicleId, driverId, start, end);
    
    // Try to create scheduled maintenance during booking
    const result = await createMaintenance({
      vehicle_id: vehicleId,
      priority: 'scheduled',
      start_datetime: start,
      end_datetime: end
    });
    
    expect(result.success).toBe(false);
    expect(result.code).toBe('MAINTENANCE_CONFLICT');
  });
  
  test('emergency maintenance should flag conflicting bookings', async () => {
    const booking = await createBooking(vehicleId, driverId, start, end);
    
    // Create emergency maintenance during booking
    await createMaintenance({
      vehicle_id: vehicleId,
      priority: 'emergency',
      start_datetime: start,
      end_datetime: end
    });
    
    // Check booking status
    const updatedBooking = await getBooking(booking.id);
    expect(updatedBooking.status).toBe('attention_required');
  });
});
```

**Cancellation Logic:**
```javascript
describe('Booking Cancellation', () => {
  test('cancelling scheduled booking should set status to cancelled', async () => {
    const booking = await createBooking({ status: 'scheduled' });
    const result = await cancelBooking(booking.id, 'User request');
    
    expect(result.status).toBe('cancelled');
    expect(result.end_datetime).toBe(booking.end_datetime); // Unchanged
  });
  
  test('cancelling active booking should set end to now and status to completed', async () => {
    const booking = await createBooking({ status: 'active' });
    const beforeCancel = new Date();
    
    const result = await cancelBooking(booking.id, 'Early completion');
    const afterCancel = new Date();
    
    expect(result.status).toBe('completed');
    const endTime = new Date(result.end_datetime);
    expect(endTime.getTime()).toBeGreaterThanOrEqual(beforeCancel.getTime());
    expect(endTime.getTime()).toBeLessThanOrEqual(afterCancel.getTime());
  });
  
  test('cancelling completed booking should fail', async () => {
    const booking = await createBooking({ status: 'completed' });
    
    await expect(cancelBooking(booking.id)).rejects.toThrow('INVALID_STATUS');
  });
});
```

---

### 2. Integration Tests

**Coverage:** Major API endpoints with database interactions

**Example Test Cases:**

**Booking Creation Flow:**
```javascript
describe('POST /api/bookings', () => {
  test('should create booking with valid data', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({
        vehicle_id: testVehicleId,
        driver_id: testDriverId,
        start_datetime: '2025-01-15T10:00:00Z',
        end_datetime: '2025-01-15T14:00:00Z'
      });
    
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.booking.status).toBe('scheduled');
  });
  
  test('should reject booking with vehicle conflict', async () => {
    // Create first booking
    await createBooking(vehicleId, driver1Id, start, end);
    
    // Try to create conflicting booking
    const response = await request(app)
      .post('/api/bookings')
      .send({
        vehicle_id: vehicleId,
        driver_id: driver2Id,
        start_datetime: start,
        end_datetime: end
      });
    
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('BOOKING_CONFLICT');
    expect(response.body.conflicts[0].type).toBe('vehicle_booking');
  });
});
```

**Search & Filter:**
```javascript
describe('GET /api/vehicles?search=', () => {
  test('should return vehicles matching search query', async () => {
    const response = await request(app)
      .get('/api/vehicles?search=toyota');
    
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    response.body.data.forEach(vehicle => {
      const matchesSearch = 
        vehicle.make.toLowerCase().includes('toyota') ||
        vehicle.model.toLowerCase().includes('toyota') ||
        vehicle.license_plate.toLowerCase().includes('toyota');
      expect(matchesSearch).toBe(true);
    });
  });
  
  test('should filter by status', async () => {
    const response = await request(app)
      .get('/api/vehicles?status=active');
    
    expect(response.status).toBe(200);
    response.body.data.forEach(vehicle => {
      expect(vehicle.status).toBe('active');
    });
  });
});
```

---

### 3. End-to-End (E2E) Tests

**Tools:** Playwright or Cypress

**Coverage Target:** Critical user paths

**Critical Paths (Must Have E2E Coverage):**

**1. Create Booking Happy Path**
```javascript
test('User can create a booking successfully', async ({ page }) => {
  // Navigate to bookings page
  await page.goto('/bookings');
  
  // Click create booking button
  await page.click('button:has-text("Create Booking")');
  
  // Fill form
  await page.selectOption('select[name="vehicle_id"]', testVehicleId);
  await page.selectOption('select[name="driver_id"]', testDriverId);
  await page.fill('input[name="start_date"]', '2025-01-15');
  await page.fill('input[name="start_time"]', '10:00');
  await page.fill('input[name="end_date"]', '2025-01-15');
  await page.fill('input[name="end_time"]', '14:00');
  
  // Submit
  await page.click('button:has-text("Save")');
  
  // Verify success
  await expect(page.locator('.toast.success')).toContainText('Booking created successfully');
  await expect(page.locator('table tbody tr')).toContainText('ABC-123');
});
```

**2. Booking Conflict Detection**
```javascript
test('User sees error when creating conflicting booking', async ({ page }) => {
  // Create first booking via API
  await createBookingViaAPI(vehicleId, driver1Id, '2025-01-15T10:00:00Z', '2025-01-15T14:00:00Z');
  
  // Try to create conflicting booking via UI
  await page.goto('/bookings/create');
  await page.selectOption('select[name="vehicle_id"]', vehicleId);
  await page.selectOption('select[name="driver_id"]', driver2Id);
  await page.fill('input[name="start_date"]', '2025-01-15');
  await page.fill('input[name="start_time"]', '12:00');
  await page.fill('input[name="end_date"]', '2025-01-15');
  await page.fill('input[name="end_time"]', '16:00');
  await page.click('button:has-text("Save")');
  
  // Verify conflict error
  await expect(page.locator('.modal.conflict')).toBeVisible();
  await expect(page.locator('.modal')).toContainText('Vehicle ABC-123 is already booked');
});
```

**3. Bulk Upload Flow**
```javascript
test('User can bulk upload vehicles via CSV', async ({ page }) => {
  await page.goto('/vehicles');
  await page.click('button:has-text("Bulk Upload")');
  
  // Upload CSV file
  const csvContent = `license_plate,vin,make,model,year,color
ABC-123,1HGBH41JXMN109186,Toyota,Camry,2022,Silver
XYZ-789,2T1BURHE0JC999999,Honda,Accord,2021,Black`;
  
  await page.setInputFiles('input[type="file"]', {
    name: 'vehicles.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csvContent)
  });
  
  // Preview and confirm
  await expect(page.locator('.preview-table tbody tr')).toHaveCount(2);
  await page.click('button:has-text("Import")');
  
  // Verify success
  await expect(page.locator('.toast.success')).toContainText('2 vehicles imported');
});
```

**4. Cancel Active Booking**
```javascript
test('User can cancel an active booking', async ({ page }) => {
  // Create and activate booking via API
  const booking = await createBookingViaAPI(vehicleId, driverId, 
    new Date().toISOString(), 
    addHours(new Date(), 2).toISOString()
  );
  await activateBookingViaAPI(booking.id);
  
  // Navigate and cancel
  await page.goto(`/bookings/${booking.id}`);
  await page.click('button:has-text("Cancel Booking")');
  
  // Fill cancellation reason
  await page.fill('textarea[name="cancellation_reason"]', 'Driver called in sick');
  await page.click('button:has-text("Confirm Cancellation")');
  
  // Verify
  await expect(page.locator('.booking-status')).toContainText('Completed');
  await expect(page.locator('.toast.success')).toContainText('Booking cancelled');
});
```

**5. Dashboard Refresh**
```javascript
test('Dashboard refreshes data when refresh button clicked', async ({ page }) => {
  await page.goto('/dashboard');
  
  // Get initial KPI value
  const initialBookings = await page.locator('.kpi-bookings-today').textContent();
  
  // Create new booking via API
  await createBookingViaAPI(vehicleId, driverId, 
    new Date().toISOString(), 
    addHours(new Date(), 2).toISOString()
  );
  
  // Click refresh
  await page.click('button:has-text("Refresh Dashboard")');
  
  // Wait for loading to complete
  await expect(page.locator('.loading-spinner')).toBeHidden();
  
  // Verify KPI updated
  const updatedBookings = await page.locator('.kpi-bookings-today').textContent();
  expect(parseInt(updatedBookings)).toBeGreaterThan(parseInt(initialBookings));
});
```

---

### 4. Test Data Management

**Approach:** Isolated test database with seed data

**Setup:**
```javascript
// beforeAll hook
beforeAll(async () => {
  // Reset test database
  await resetTestDatabase();
  
  // Seed with standard test data
  testVehicles = await seedVehicles(5);
  testDrivers = await seedDrivers(10);
  testMaintenance = await seedMaintenance(3);
});

// afterEach hook
afterEach(async () => {
  // Clean up test-specific data
  await cleanupBookings();
  await cleanupDynamicMaintenance();
});
```

**Seed Data Requirements:**
- 5 active vehicles
- 10 active drivers
- 3 scheduled maintenance entries
- 2 completed bookings (for history)
- 1 attention_required booking (for dashboard testing)

---

### 5. Performance Tests (Optional for Prototype)

**Not required for prototype, but recommended if time permits:**

**Conflict Detection Performance:**
```javascript
test('conflict detection completes within 500ms for 1000 bookings', async () => {
  // Seed 1000 bookings
  await seedBookings(1000);
  
  const start = Date.now();
  await checkVehicleConflicts(vehicleId, newStart, newEnd);
  const duration = Date.now() - start;
  
  expect(duration).toBeLessThan(500);
});
```

**Dashboard Load Time:**
```javascript
test('dashboard KPIs load within 2 seconds', async () => {
  const start = Date.now();
  const kpis = await fetchDashboardKPIs();
  const duration = Date.now() - start;
  
  expect(duration).toBeLessThan(2000);
});
```

---

### Test Execution Strategy

**Development:**
- Run unit tests on file save (watch mode)
- Run integration tests before commits
- Run E2E tests before PRs

**CI/CD Pipeline:**
1. Linting & formatting checks
2. Unit tests (parallel execution)
3. Integration tests (sequential, requires DB)
4. E2E tests (sequential, requires full stack)
5. Coverage report (require 70%+ for prototype)

**Test Reporting:**
- Use Jest for unit/integration tests
- Use Playwright for E2E tests
- Generate coverage reports with Istanbul
- Fail CI if critical paths have no E2E coverage

---

## API Specifications

### RESTful Endpoint Summary

| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|---------------|
| GET | /api/vehicles | List vehicles with search/filter | No (prototype) |
| POST | /api/vehicles | Create vehicle | No |
| GET | /api/vehicles/:id | Get vehicle details | No |
| PATCH | /api/vehicles/:id | Update vehicle | No |
| DELETE | /api/vehicles/:id | Delete vehicle | No |
| POST | /api/vehicles/bulk | Bulk import vehicles | No |
| GET | /api/drivers | List drivers with search/filter | No |
| POST | /api/drivers | Create driver | No |
| GET | /api/drivers/:id | Get driver details | No |
| PATCH | /api/drivers/:id | Update driver | No |
| DELETE | /api/drivers/:id | Delete driver | No |
| POST | /api/drivers/bulk | Bulk import drivers | No |
| GET | /api/bookings | List bookings with search/filter | No |
| POST | /api/bookings | Create booking (with conflict check) | No |
| GET | /api/bookings/:id | Get booking details | No |
| PATCH | /api/bookings/:id | Update booking | No |
| DELETE | /api/bookings/:id | Delete booking | No |
| PATCH | /api/bookings/:id/cancel | Cancel booking | No |
| GET | /api/bookings/attention-required | Get bookings needing attention | No |
| GET | /api/maintenance | List maintenance with search/filter | No |
| POST | /api/maintenance | Create maintenance (with priority logic) | No |
| GET | /api/maintenance/:id | Get maintenance details | No |
| PATCH | /api/maintenance/:id | Update/reschedule maintenance | No |
| DELETE | /api/maintenance/:id | Delete maintenance | No |
| GET | /api/dashboard/kpis | Get all dashboard KPI metrics | No |
| GET | /api/dashboard/upcoming-bookings | Get upcoming bookings (24-48hrs) | No |
| GET | /api/dashboard/vehicle-availability | Get vehicle availability snapshot | No |

---

This comprehensive requirements document provides the detailed specifications needed for implementation, covering maintenance priority logic, cancellation flows, timezone handling, search/filter requirements, complete validation rules, dashboard specifications, error handling, and a thorough testing strategy.

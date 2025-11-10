# Fleet Booking System - Data Model & Relationships

## Entity Relationship Diagram

```
┌─────────────────┐
│    VEHICLE      │
│─────────────────│
│ id (PK)         │
│ license_plate   │◄─────┐
│ vin             │      │
│ make            │      │
│ model           │      │
│ year            │      │
│ color           │      │
│ status          │      │
│ created_at      │      │
│ updated_at      │      │
└─────────────────┘      │
         │               │
         │ 1             │ 1
         │               │
         │ *             │ *
         ▼               │
┌─────────────────┐      │
│  MAINTENANCE    │      │
│─────────────────│      │
│ id (PK)         │      │
│ vehicle_id (FK) │──────┘
│ maintenance_type│
│ description     │
│ start_datetime  │
│ end_datetime    │
│ status          │
│ created_at      │
│ updated_at      │
└─────────────────┘


┌─────────────────┐
│     DRIVER      │
│─────────────────│
│ id (PK)         │◄─────┐
│ first_name      │      │
│ last_name       │      │
│ email           │      │
│ phone           │      │
│ address         │      │
│ status          │      │
│ created_at      │      │
│ updated_at      │      │
└─────────────────┘      │
                         │
                         │ 1
                         │
                         │ *
                         │
┌─────────────────────────────────┐
│          BOOKING                │
│─────────────────────────────────│
│ id (PK)                         │
│ vehicle_id (FK) ────────────────┼──► VEHICLE
│ driver_id (FK)  ────────────────┘
│ start_datetime                  │
│ end_datetime                    │
│ status                          │
│ cancellation_reason             │
│ created_at                      │
│ updated_at                      │
└─────────────────────────────────┘
```

---

## Entity Definitions

### 1. VEHICLE

**Purpose:** Stores fleet vehicle information with unique identification and operational status.

| Column         | Type         | Constraints                    | Description                           |
|----------------|--------------|--------------------------------|---------------------------------------|
| id             | UUID         | PRIMARY KEY                    | Unique vehicle identifier             |
| license_plate  | VARCHAR(20)  | UNIQUE, NOT NULL               | Vehicle license plate number          |
| vin            | VARCHAR(17)  | UNIQUE, NOT NULL               | Vehicle Identification Number         |
| make           | VARCHAR(50)  | NOT NULL                       | Vehicle manufacturer (e.g., Toyota)   |
| model          | VARCHAR(50)  | NOT NULL                       | Vehicle model (e.g., Camry)           |
| year           | INTEGER      | NOT NULL, CHECK (year >= 1900) | Manufacturing year                    |
| color          | VARCHAR(30)  | NULL                           | Vehicle color                         |
| status         | ENUM         | NOT NULL, DEFAULT 'active'     | active, inactive                      |
| created_at     | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Record creation timestamp             |
| updated_at     | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Last update timestamp                 |

**Indexes:**
- Primary: `id`
- Unique: `license_plate`, `vin`
- Filter: `status`

**Business Rules:**
- License plate must be unique across all vehicles (enforced by database)
- VIN must be exactly 17 alphanumeric characters
- Status can only be 'active' or 'inactive'
- Inactive vehicles cannot be selected for new bookings

---

### 2. DRIVER

**Purpose:** Stores driver information with contact details and availability status.

| Column         | Type         | Constraints                    | Description                           |
|----------------|--------------|--------------------------------|---------------------------------------|
| id             | UUID         | PRIMARY KEY                    | Unique driver identifier              |
| first_name     | VARCHAR(50)  | NOT NULL                       | Driver's first name                   |
| last_name      | VARCHAR(50)  | NOT NULL                       | Driver's last name                    |
| email          | VARCHAR(100) | UNIQUE, NOT NULL               | Driver's email address                |
| phone          | VARCHAR(20)  | NULL                           | Driver's phone number                 |
| address        | TEXT         | NULL                           | Driver's address                      |
| status         | ENUM         | NOT NULL, DEFAULT 'active'     | active, inactive                      |
| created_at     | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Record creation timestamp             |
| updated_at     | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Last update timestamp                 |

**Indexes:**
- Primary: `id`
- Unique: `email`
- Filter: `status`

**Business Rules:**
- Email must be unique and valid format
- Status can only be 'active' or 'inactive'
- Inactive drivers cannot be selected for new bookings
- Full name is stored as separate first_name and last_name for search flexibility

---

### 3. MAINTENANCE

**Purpose:** Tracks vehicle maintenance periods. Supports both scheduled maintenance (lower priority than bookings) and emergency/unplanned maintenance (higher priority than bookings).

| Column            | Type         | Constraints                    | Description                           |
|-------------------|--------------|--------------------------------|---------------------------------------|
| id                | UUID         | PRIMARY KEY                    | Unique maintenance record identifier  |
| vehicle_id        | UUID         | FOREIGN KEY → vehicle(id), NOT NULL | Reference to vehicle                |
| maintenance_type  | VARCHAR(50)  | NOT NULL                       | Type of maintenance (oil change, etc.)|
| priority          | ENUM         | NOT NULL, DEFAULT 'scheduled'  | scheduled, emergency                  |
| description       | TEXT         | NULL                           | Detailed maintenance description      |
| start_datetime    | TIMESTAMPTZ  | NOT NULL                       | Maintenance start date/time (UTC)     |
| end_datetime      | TIMESTAMPTZ  | NOT NULL                       | Maintenance end date/time (UTC)       |
| status            | ENUM         | NOT NULL, DEFAULT 'scheduled'  | scheduled, in_progress, completed, cancelled |
| created_at        | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()        | Record creation timestamp (UTC)       |
| updated_at        | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()        | Last update timestamp (UTC)           |

**Indexes:**
- Primary: `id`
- Foreign Key: `vehicle_id`
- Composite: `(vehicle_id, start_datetime, end_datetime)` for overlap queries
- Filter: `status`, `priority`

**Constraints:**
```sql
CHECK (end_datetime > start_datetime)
```

**Business Rules:**
- End datetime must be after start datetime
- Single maintenance window (no recurring maintenance in prototype)
- Maintenance can be rescheduled (update start/end times)
- Maintenance can be cancelled (status = 'cancelled')
- **Priority Rules:**
  - **Emergency/Unplanned** (`priority = 'emergency'`): Takes precedence over scheduled bookings. When created, existing bookings during this period are automatically marked as `attention_required`.
  - **Scheduled** (`priority = 'scheduled'`): Lower priority than bookings. Cannot be scheduled if active bookings exist during the time window (conflict validation required).
- Only 'scheduled' and 'in_progress' maintenance affects availability
- 'completed' and 'cancelled' maintenance does not affect availability
- When rescheduling, conflict checks are performed and conflicts are highlighted to user

---

### 4. BOOKING

**Purpose:** Manages vehicle reservations by drivers with conflict prevention and status tracking. All datetimes stored in UTC.

| Column              | Type         | Constraints                    | Description                           |
|---------------------|--------------|--------------------------------|---------------------------------------|
| id                  | UUID         | PRIMARY KEY                    | Unique booking identifier             |
| vehicle_id          | UUID         | FOREIGN KEY → vehicle(id), NOT NULL | Reference to booked vehicle         |
| driver_id           | UUID         | FOREIGN KEY → driver(id), NOT NULL | Reference to assigned driver        |
| start_datetime      | TIMESTAMPTZ  | NOT NULL                       | Booking start date/time (UTC)         |
| end_datetime        | TIMESTAMPTZ  | NOT NULL                       | Booking end date/time (UTC)           |
| status              | ENUM         | NOT NULL, DEFAULT 'scheduled'  | scheduled, active, completed, attention_required, cancelled |
| cancellation_reason | TEXT         | NULL                           | Reason if status is cancelled         |
| created_at          | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()        | Record creation timestamp (UTC)       |
| updated_at          | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()        | Last update timestamp (UTC)           |

**Indexes:**
- Primary: `id`
- Foreign Keys: `vehicle_id`, `driver_id`
- Composite: `(vehicle_id, start_datetime, end_datetime)` for conflict detection
- Composite: `(driver_id, start_datetime, end_datetime)` for conflict detection
- Filter: `status`

**Constraints:**
```sql
CHECK (end_datetime > start_datetime)
```

**Business Rules:**
- End datetime must be after start datetime
- Cannot book inactive vehicles or drivers
- Must pass all conflict checks before creation
- Status transitions are managed by application logic
- **Cancellation Logic:**
  - User can cancel bookings with status 'scheduled' or 'active'
  - On cancellation:
    - If status is 'active': Set `end_datetime = NOW()` and `status = 'completed'`
    - If status is 'scheduled': Set `status = 'cancelled'`
    - Store reason in `cancellation_reason`
- **Timezone Handling:**
  - All datetimes stored as TIMESTAMPTZ (UTC) in database
  - Frontend displays times in user's browser timezone
  - API accepts ISO 8601 format with timezone information

---

## Relationships

### Vehicle ↔ Maintenance (1:N)
- **Type:** One-to-Many
- **Relationship:** One vehicle can have multiple maintenance periods
- **Foreign Key:** `maintenance.vehicle_id` → `vehicle.id`
- **Cascade Behavior:** 
  - **ON DELETE:** RESTRICT (cannot delete vehicle with scheduled/in_progress maintenance)
  - **ON UPDATE:** CASCADE

**Implementation:**
```sql
FOREIGN KEY (vehicle_id) 
  REFERENCES vehicle(id) 
  ON DELETE RESTRICT 
  ON UPDATE CASCADE
```

---

### Vehicle ↔ Booking (1:N)
- **Type:** One-to-Many
- **Relationship:** One vehicle can have multiple bookings
- **Foreign Key:** `booking.vehicle_id` → `vehicle.id`
- **Cascade Behavior:**
  - **ON DELETE:** RESTRICT (cannot delete vehicle with active/scheduled bookings)
  - **ON UPDATE:** CASCADE

**Implementation:**
```sql
FOREIGN KEY (vehicle_id) 
  REFERENCES vehicle(id) 
  ON DELETE RESTRICT 
  ON UPDATE CASCADE
```

---

### Driver ↔ Booking (1:N)
- **Type:** One-to-Many
- **Relationship:** One driver can have multiple bookings
- **Foreign Key:** `booking.driver_id` → `driver.id`
- **Cascade Behavior:**
  - **ON DELETE:** RESTRICT (cannot delete driver with active/scheduled bookings)
  - **ON UPDATE:** CASCADE

**Implementation:**
```sql
FOREIGN KEY (driver_id) 
  REFERENCES driver(id) 
  ON DELETE RESTRICT 
  ON UPDATE CASCADE
```

---

## PostgreSQL Schema (Complete)

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create ENUM types
CREATE TYPE vehicle_status AS ENUM ('active', 'inactive');
CREATE TYPE driver_status AS ENUM ('active', 'inactive');
CREATE TYPE maintenance_priority AS ENUM ('scheduled', 'emergency');
CREATE TYPE maintenance_status AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled');
CREATE TYPE booking_status AS ENUM ('scheduled', 'active', 'completed', 'attention_required', 'cancelled');

-- VEHICLE table
CREATE TABLE vehicle (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    license_plate VARCHAR(20) UNIQUE NOT NULL,
    vin VARCHAR(17) UNIQUE NOT NULL,
    make VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INTEGER NOT NULL CHECK (year >= 1900 AND year <= EXTRACT(YEAR FROM CURRENT_DATE) + 1),
    color VARCHAR(30),
    status vehicle_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- DRIVER table
CREATE TABLE driver (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    status driver_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- MAINTENANCE table
CREATE TABLE maintenance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID NOT NULL,
    maintenance_type VARCHAR(50) NOT NULL,
    priority maintenance_priority NOT NULL DEFAULT 'scheduled',
    description TEXT,
    start_datetime TIMESTAMPTZ NOT NULL,
    end_datetime TIMESTAMPTZ NOT NULL,
    status maintenance_status NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT fk_maintenance_vehicle 
        FOREIGN KEY (vehicle_id) 
        REFERENCES vehicle(id) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE,
    
    CONSTRAINT chk_maintenance_datetime 
        CHECK (end_datetime > start_datetime)
);

-- BOOKING table
CREATE TABLE booking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID NOT NULL,
    driver_id UUID NOT NULL,
    start_datetime TIMESTAMPTZ NOT NULL,
    end_datetime TIMESTAMPTZ NOT NULL,
    status booking_status NOT NULL DEFAULT 'scheduled',
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT fk_booking_vehicle 
        FOREIGN KEY (vehicle_id) 
        REFERENCES vehicle(id) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE,
    
    CONSTRAINT fk_booking_driver 
        FOREIGN KEY (driver_id) 
        REFERENCES driver(id) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE,
    
    CONSTRAINT chk_booking_datetime 
        CHECK (end_datetime > start_datetime)
);

-- Create indexes for performance
CREATE INDEX idx_vehicle_status ON vehicle(status);
CREATE INDEX idx_driver_status ON driver(status);
CREATE INDEX idx_maintenance_vehicle_dates ON maintenance(vehicle_id, start_datetime, end_datetime);
CREATE INDEX idx_maintenance_status ON maintenance(status);
CREATE INDEX idx_maintenance_priority ON maintenance(priority);
CREATE INDEX idx_booking_vehicle_dates ON booking(vehicle_id, start_datetime, end_datetime);
CREATE INDEX idx_booking_driver_dates ON booking(driver_id, start_datetime, end_datetime);
CREATE INDEX idx_booking_status ON booking(status);
CREATE INDEX idx_booking_datetimes ON booking(start_datetime, end_datetime);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_vehicle_updated_at BEFORE UPDATE ON vehicle
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_driver_updated_at BEFORE UPDATE ON driver
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_maintenance_updated_at BEFORE UPDATE ON maintenance
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_updated_at BEFORE UPDATE ON booking
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

---

## Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum VehicleStatus {
  active
  inactive
}

enum DriverStatus {
  active
  inactive
}

enum MaintenancePriority {
  scheduled
  emergency
}

enum MaintenanceStatus {
  scheduled
  in_progress
  completed
  cancelled
}

enum BookingStatus {
  scheduled
  active
  completed
  attention_required
  cancelled
}

model Vehicle {
  id            String         @id @default(uuid())
  licensePlate  String         @unique @map("license_plate") @db.VarChar(20)
  vin           String         @unique @db.VarChar(17)
  make          String         @db.VarChar(50)
  model         String         @db.VarChar(50)
  year          Int
  color         String?        @db.VarChar(30)
  status        VehicleStatus  @default(active)
  createdAt     DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime       @updatedAt @map("updated_at") @db.Timestamptz(6)
  
  maintenances  Maintenance[]
  bookings      Booking[]

  @@index([status])
  @@map("vehicle")
}

model Driver {
  id         String       @id @default(uuid())
  firstName  String       @map("first_name") @db.VarChar(50)
  lastName   String       @map("last_name") @db.VarChar(50)
  email      String       @unique @db.VarChar(100)
  phone      String?      @db.VarChar(20)
  address    String?      @db.Text
  status     DriverStatus @default(active)
  createdAt  DateTime     @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt  DateTime     @updatedAt @map("updated_at") @db.Timestamptz(6)
  
  bookings   Booking[]

  @@index([status])
  @@map("driver")
}

model Maintenance {
  id               String              @id @default(uuid())
  vehicleId        String              @map("vehicle_id")
  maintenanceType  String              @map("maintenance_type") @db.VarChar(50)
  priority         MaintenancePriority @default(scheduled)
  description      String?             @db.Text
  startDatetime    DateTime            @map("start_datetime") @db.Timestamptz(6)
  endDatetime      DateTime            @map("end_datetime") @db.Timestamptz(6)
  status           MaintenanceStatus   @default(scheduled)
  createdAt        DateTime            @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime            @updatedAt @map("updated_at") @db.Timestamptz(6)
  
  vehicle          Vehicle             @relation(fields: [vehicleId], references: [id], onDelete: Restrict)

  @@index([vehicleId, startDatetime, endDatetime])
  @@index([status])
  @@index([priority])
  @@map("maintenance")
}

model Booking {
  id                 String        @id @default(uuid())
  vehicleId          String        @map("vehicle_id")
  driverId           String        @map("driver_id")
  startDatetime      DateTime      @map("start_datetime") @db.Timestamptz(6)
  endDatetime        DateTime      @map("end_datetime") @db.Timestamptz(6)
  status             BookingStatus @default(scheduled)
  cancellationReason String?       @map("cancellation_reason") @db.Text
  createdAt          DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt          DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)
  
  vehicle            Vehicle       @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  driver             Driver        @relation(fields: [driverId], references: [id], onDelete: Restrict)

  @@index([vehicleId, startDatetime, endDatetime])
  @@index([driverId, startDatetime, endDatetime])
  @@index([status])
  @@index([startDatetime, endDatetime])
  @@map("booking")
}
```

---

## Conflict Detection Queries

### 1. Check for Vehicle Booking Conflicts

```sql
-- Check if vehicle is already booked during the requested period
SELECT COUNT(*) 
FROM booking
WHERE vehicle_id = $1
  AND status IN ('scheduled', 'active')
  AND (
    -- New booking starts during existing booking
    (start_datetime <= $2 AND end_datetime > $2)
    OR
    -- New booking ends during existing booking
    (start_datetime < $3 AND end_datetime >= $3)
    OR
    -- New booking completely contains existing booking
    (start_datetime >= $2 AND end_datetime <= $3)
  )
  AND id != $4; -- Exclude current booking if updating
```

**Prisma Example:**
```typescript
const conflictingBookings = await prisma.booking.findMany({
  where: {
    vehicleId: vehicleId,
    status: { in: ['scheduled', 'active'] },
    OR: [
      {
        AND: [
          { startDatetime: { lte: newStart } },
          { endDatetime: { gt: newStart } }
        ]
      },
      {
        AND: [
          { startDatetime: { lt: newEnd } },
          { endDatetime: { gte: newEnd } }
        ]
      },
      {
        AND: [
          { startDatetime: { gte: newStart } },
          { endDatetime: { lte: newEnd } }
        ]
      }
    ],
    NOT: { id: bookingId } // Exclude self when updating
  }
});
```

---

### 2. Check for Driver Booking Conflicts

```sql
-- Check if driver is already assigned to another booking
SELECT COUNT(*) 
FROM booking
WHERE driver_id = $1
  AND status IN ('scheduled', 'active')
  AND (
    (start_datetime <= $2 AND end_datetime > $2)
    OR
    (start_datetime < $3 AND end_datetime >= $3)
    OR
    (start_datetime >= $2 AND end_datetime <= $3)
  )
  AND id != $4;
```

---

### 3. Check for Maintenance Window Conflicts

```sql
-- Check if vehicle is in maintenance during booking period
SELECT COUNT(*) 
FROM maintenance
WHERE vehicle_id = $1
  AND status IN ('scheduled', 'in_progress')
  AND (
    (start_datetime <= $2 AND end_datetime > $2)
    OR
    (start_datetime < $3 AND end_datetime >= $3)
    OR
    (start_datetime >= $2 AND end_datetime <= $3)
  );
```

**Prisma Example:**
```typescript
const maintenanceConflicts = await prisma.maintenance.findMany({
  where: {
    vehicleId: vehicleId,
    status: { in: ['scheduled', 'in_progress'] },
    OR: [
      {
        AND: [
          { startDatetime: { lte: newStart } },
          { endDatetime: { gt: newStart } }
        ]
      },
      {
        AND: [
          { startDatetime: { lt: newEnd } },
          { endDatetime: { gte: newEnd } }
        ]
      },
      {
        AND: [
          { startDatetime: { gte: newStart } },
          { endDatetime: { lte: newEnd } }
        ]
      }
    ]
  }
});
```

---

## Common Queries

### Dashboard KPI Queries

```sql
-- Total Active Vehicles
SELECT COUNT(*) FROM vehicle WHERE status = 'active';

-- Total Active Drivers
SELECT COUNT(*) FROM driver WHERE status = 'active';

-- Bookings Today
SELECT COUNT(*) 
FROM booking 
WHERE DATE(start_datetime) = CURRENT_DATE 
  AND status IN ('scheduled', 'active');

-- Vehicles Currently in Maintenance
SELECT COUNT(DISTINCT vehicle_id)
FROM maintenance
WHERE status IN ('scheduled', 'in_progress')
  AND start_datetime <= NOW()
  AND end_datetime >= NOW();

-- Upcoming Bookings (Next 24-48 hours)
SELECT 
  b.id,
  b.start_datetime,
  b.end_datetime,
  b.status,
  d.first_name || ' ' || d.last_name AS driver_name,
  v.license_plate,
  v.make || ' ' || v.model AS vehicle_name
FROM booking b
JOIN driver d ON b.driver_id = d.id
JOIN vehicle v ON b.vehicle_id = v.id
WHERE b.start_datetime BETWEEN NOW() AND NOW() + INTERVAL '48 hours'
  AND b.status IN ('scheduled', 'active')
ORDER BY b.start_datetime ASC
LIMIT 10;

-- Booking Status Breakdown (for donut chart)
SELECT status, COUNT(*) as count
FROM booking
WHERE start_datetime >= NOW() - INTERVAL '30 days'
GROUP BY status;

-- Vehicle Availability Snapshot
SELECT 
  v.id,
  v.license_plate,
  v.make,
  v.model,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM booking b 
      WHERE b.vehicle_id = v.id 
        AND b.status IN ('scheduled', 'active')
        AND b.start_datetime <= NOW() 
        AND b.end_datetime >= NOW()
    ) THEN 'booked'
    WHEN EXISTS (
      SELECT 1 FROM maintenance m 
      WHERE m.vehicle_id = v.id 
        AND m.status IN ('scheduled', 'in_progress')
        AND m.start_datetime <= NOW() 
        AND m.end_datetime >= NOW()
    ) THEN 'maintenance'
    WHEN v.status = 'inactive' THEN 'inactive'
    ELSE 'available'
  END as availability_status
FROM vehicle v
WHERE v.status = 'active'
ORDER BY v.license_plate;
```

---

## Status Management Logic

### Booking Status Transitions

```
┌──────────────┐
│  scheduled   │  (Initial state when created)
└──────┬───────┘
       │
       │ Automatic: NOW >= start_datetime
       ▼
┌──────────────┐
│    active    │  (Booking is currently in progress)
└──────┬───────┘
       │
       │ Automatic: NOW >= end_datetime
       │ OR Manual: User cancels (end_datetime set to NOW)
       ▼
┌──────────────┐
│  completed   │  (Booking has ended)
└──────────────┘

       ┌────────────────────────┐
       │  attention_required    │  (Emergency maintenance conflict detected)
       └────────────────────────┘
              ▲
              │ Automatic: Emergency maintenance created/rescheduled
              │            with overlapping time window
              │
       ┌──────┴───────┐
       │  scheduled   │
       │  or active   │
       └──────────────┘

       ┌──────────────┐
       │  cancelled   │  (Manual cancellation by user - only for scheduled)
       └──────────────┘
              ▲
              │ Manual: User cancels scheduled booking
              │
       ┌──────┴───────┐
       │  scheduled   │
       │  or att_req  │
       └──────────────┘
```

### Status Transition Rules

| From Status | To Status | Trigger | Additional Actions |
|-------------|-----------|---------|-------------------|
| scheduled | active | Automatic: NOW >= start_datetime | None |
| scheduled | cancelled | Manual: User cancels | Store cancellation_reason |
| scheduled | attention_required | Automatic: Emergency maintenance overlaps | Flag for user review |
| active | completed | Automatic: NOW >= end_datetime | None |
| active | completed | Manual: User cancels | Set end_datetime = NOW, store reason |
| attention_required | cancelled | Manual: User cancels | Store cancellation_reason |
| attention_required | active | Automatic: NOW >= start_datetime AND emergency maintenance resolved | Clear attention flag |
| completed | (no transitions) | N/A | Final state |
| cancelled | (no transitions) | N/A | Final state |

### Automatic Status Update Query (Cron Job - Every 5 Minutes)

```sql
-- 1. Update scheduled bookings to active when start time reached
UPDATE booking
SET status = 'active'
WHERE status = 'scheduled'
  AND start_datetime <= NOW()
  AND end_datetime > NOW();

-- 2. Update active bookings to completed when end time reached
UPDATE booking
SET status = 'completed'
WHERE status = 'active'
  AND end_datetime <= NOW();

-- 3. Flag bookings with emergency maintenance conflicts
UPDATE booking
SET status = 'attention_required'
WHERE status IN ('scheduled', 'active')
  AND EXISTS (
    SELECT 1 FROM maintenance m
    WHERE m.vehicle_id = booking.vehicle_id
      AND m.priority = 'emergency'
      AND m.status IN ('scheduled', 'in_progress')
      AND m.start_datetime < booking.end_datetime
      AND m.end_datetime > booking.start_datetime
  );

-- 4. Clear attention_required status when emergency maintenance is resolved
UPDATE booking
SET status = CASE 
  WHEN NOW() >= start_datetime AND NOW() < end_datetime THEN 'active'
  WHEN NOW() < start_datetime THEN 'scheduled'
  ELSE 'completed'
END
WHERE status = 'attention_required'
  AND NOT EXISTS (
    SELECT 1 FROM maintenance m
    WHERE m.vehicle_id = booking.vehicle_id
      AND m.priority = 'emergency'
      AND m.status IN ('scheduled', 'in_progress')
      AND m.start_datetime < booking.end_datetime
      AND m.end_datetime > booking.start_datetime
  );
```

### Maintenance Priority Impact on Bookings

**Scheduled Maintenance Creation/Update:**
```javascript
// Backend validation before creating/updating scheduled maintenance
async function validateScheduledMaintenance(vehicleId, startDatetime, endDatetime, maintenanceId = null) {
  const conflictingBookings = await prisma.booking.findMany({
    where: {
      vehicleId: vehicleId,
      status: { in: ['scheduled', 'active'] },
      OR: [
        {
          AND: [
            { startDatetime: { lte: startDatetime } },
            { endDatetime: { gt: startDatetime } }
          ]
        },
        {
          AND: [
            { startDatetime: { lt: endDatetime } },
            { endDatetime: { gte: endDatetime } }
          ]
        },
        {
          AND: [
            { startDatetime: { gte: startDatetime } },
            { endDatetime: { lte: endDatetime } }
          ]
        }
      ],
      NOT: maintenanceId ? { id: maintenanceId } : undefined
    },
    include: {
      driver: true,
      vehicle: true
    }
  });
  
  if (conflictingBookings.length > 0) {
    throw new ConflictError('MAINTENANCE_CONFLICT', conflictingBookings);
  }
  
  return true;
}
```

**Emergency Maintenance Creation/Update:**
```javascript
// Backend logic for emergency maintenance - auto-flags bookings
async function createEmergencyMaintenance(data) {
  // Create maintenance first
  const maintenance = await prisma.maintenance.create({
    data: {
      ...data,
      priority: 'emergency'
    }
  });
  
  // Find and flag conflicting bookings
  const affectedBookings = await prisma.booking.updateMany({
    where: {
      vehicleId: data.vehicleId,
      status: { in: ['scheduled', 'active'] },
      OR: [
        {
          AND: [
            { startDatetime: { lt: data.endDatetime } },
            { endDatetime: { gt: data.startDatetime } }
          ]
        }
      ]
    },
    data: {
      status: 'attention_required'
    }
  });
  
  return {
    maintenance,
    affectedBookingsCount: affectedBookings.count
  };
}
```

### Booking Cancellation Logic

```javascript
// Backend endpoint: PATCH /api/bookings/:id/cancel
async function cancelBooking(bookingId, cancellationReason) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId }
  });
  
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  
  // Check if cancellation is allowed
  if (booking.status === 'completed' || booking.status === 'cancelled') {
    throw new BusinessLogicError('INVALID_STATUS', 
      `Cannot cancel a ${booking.status} booking`);
  }
  
  // Determine new status and end time based on current status
  let newStatus;
  let newEndDatetime;
  
  if (booking.status === 'active') {
    // Active booking: mark as completed with current time as end
    newStatus = 'completed';
    newEndDatetime = new Date(); // NOW in UTC
  } else {
    // Scheduled or attention_required: mark as cancelled
    newStatus = 'cancelled';
    newEndDatetime = booking.endDatetime; // Keep original end time
  }
  
  // Update booking
  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: newStatus,
      endDatetime: newEndDatetime,
      cancellationReason: cancellationReason || null
    }
  });
  
  return updatedBooking;
}
```

---

## Data Integrity Rules Summary

| Scenario | Rule | Implementation |
|----------|------|----------------|
| Delete vehicle with future bookings | PREVENT | Foreign key RESTRICT |
| Delete driver with future bookings | PREVENT | Foreign key RESTRICT |
| Create overlapping vehicle bookings | PREVENT | Application-level validation |
| Create overlapping driver bookings | PREVENT | Application-level validation |
| Book during maintenance window | PREVENT | Application-level validation |
| Inactivate vehicle with future bookings | ALLOW but flag bookings | Application triggers status update |
| Inactivate driver with future bookings | ALLOW but flag bookings | Application triggers status update |
| Book inactive vehicle/driver | PREVENT | Application-level validation |
| Maintenance overlap with booking | FLAG booking as attention_required | Cron job checks |
| End datetime before start datetime | PREVENT | Database CHECK constraint |

---

## Migration Strategy

### Initial Migration Order:
1. Create ENUM types
2. Create `vehicle` table
3. Create `driver` table
4. Create `maintenance` table (depends on vehicle)
5. Create `booking` table (depends on vehicle and driver)
6. Create indexes
7. Create triggers

### Soft Delete Alternative (Optional Enhancement):

If you prefer soft deletes instead of RESTRICT:

```sql
-- Add deleted_at column to all tables
ALTER TABLE vehicle ADD COLUMN deleted_at TIMESTAMP;
ALTER TABLE driver ADD COLUMN deleted_at TIMESTAMP;
ALTER TABLE maintenance ADD COLUMN deleted_at TIMESTAMP;
ALTER TABLE booking ADD COLUMN deleted_at TIMESTAMP;

-- Create indexes on deleted_at for filtering
CREATE INDEX idx_vehicle_deleted ON vehicle(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX idx_driver_deleted ON driver(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX idx_maintenance_deleted ON maintenance(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX idx_booking_deleted ON booking(deleted_at) WHERE deleted_at IS NOT NULL;

-- Modify all queries to include: WHERE deleted_at IS NULL
```

This allows "deleting" entities while preserving historical relationships and data integrity.

---

## Sample Data Scripts

```sql
-- Insert sample vehicles
INSERT INTO vehicle (license_plate, vin, make, model, year, color, status) VALUES
('ABC-123', '1HGBH41JXMN109186', 'Toyota', 'Camry', 2022, 'Silver', 'active'),
('XYZ-789', '2T1BURHE0JC999999', 'Honda', 'Accord', 2021, 'Black', 'active'),
('DEF-456', '5YJSA1E14HF000001', 'Tesla', 'Model S', 2023, 'White', 'active');

-- Insert sample drivers
INSERT INTO driver (first_name, last_name, email, phone, status) VALUES
('John', 'Doe', 'john.doe@example.com', '+1-555-0101', 'active'),
('Jane', 'Smith', 'jane.smith@example.com', '+1-555-0102', 'active'),
('Bob', 'Johnson', 'bob.johnson@example.com', '+1-555-0103', 'active');

-- Insert sample maintenance (using vehicle IDs from above)
INSERT INTO maintenance (vehicle_id, maintenance_type, description, start_datetime, end_datetime, status)
SELECT 
  v.id,
  'Oil Change',
  'Regular 5000-mile oil change service',
  NOW() + INTERVAL '2 days',
  NOW() + INTERVAL '2 days 3 hours',
  'scheduled'
FROM vehicle v WHERE v.license_plate = 'ABC-123';

-- Insert sample bookings
INSERT INTO booking (vehicle_id, driver_id, start_datetime, end_datetime, status)
SELECT 
  v.id,
  d.id,
  NOW() + INTERVAL '1 day',
  NOW() + INTERVAL '1 day 4 hours',
  'scheduled'
FROM vehicle v, driver d 
WHERE v.license_plate = 'XYZ-789' 
  AND d.email = 'john.doe@example.com';
```

---

This data model provides a complete foundation for your fleet booking prototype with clear relationships, constraints, and query patterns for conflict detection and dashboard metrics.

# Fleet Booking System

A comprehensive fleet management system for managing vehicles, drivers, bookings, and maintenance schedules with intelligent conflict detection and automated status management.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technical Architecture](#technical-architecture)
- [Screenshots](#screenshots)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [License](#license)

---

## Overview

The Fleet Booking System is a full-stack web application designed to streamline fleet operations by providing a centralized platform for managing vehicles, drivers, bookings, and maintenance. The system includes intelligent conflict detection, automated status transitions, and real-time analytics to help fleet managers make informed decisions.

### Key Highlights

- **Real-time Dashboard** with KPIs and analytics
- **Intelligent Conflict Detection** across vehicles, drivers, and maintenance schedules
- **Automated Status Management** using scheduled tasks
- **Comprehensive Search & Filtering** across all entities
- **Side Panel Interface** for quick actions without page navigation
- **Bulk Operations** support for efficient data management

---

## Features

### 1. Dashboard

![Dashboard](./screenshots/dashboard.png)

The dashboard provides an at-a-glance view of your fleet operations with:

#### Key Performance Indicators (KPIs)
- **Total Vehicles**: Count of all vehicles in the fleet
- **Active Drivers**: Number of drivers currently available
- **Bookings Today**: Real-time count of today's bookings
- **Vehicles in Maintenance**: Count of vehicles currently under maintenance

#### Attention Required Widget
Displays items that need immediate action:
- **Emergency Maintenance**: High-priority maintenance requiring immediate attention
- **Overdue Bookings**: Active bookings that have passed their end time
- **Bookings Needing Attention**: Bookings flagged due to emergency maintenance conflicts

**Logic**: The system automatically flags bookings as "attention required" when emergency maintenance is scheduled for the same vehicle during the booking period. This helps prevent service disruptions.

#### Vehicle Bookings Chart
Interactive column chart showing booking trends with:
- **Date Range Filters**: Last 7 days, Last 30 days, Next 7 days, Next 30 days
- **Multi-day Booking Logic**: Bookings spanning multiple days are counted on each day they span (e.g., a booking from Dec 1-5 counts on Dec 1, 2, 3, 4, and 5)

#### Vehicle Utilization Table
Shows the top 10 vehicles by utilization over the last 30 days:
- Vehicle details and current status
- Total bookings and hours booked
- Utilization percentage with visual progress bar

**Calculation Logic**: Utilization % = (Total Hours Booked / 240 hours) × 100, where 240 hours = 8 hours/day × 30 days

---

### 2. Vehicles Management

![Vehicles](./screenshots/vehicles.png)

Comprehensive vehicle fleet management with full CRUD operations:

#### Features
- **Vehicle Listing**: Paginated table showing all vehicles with status indicators
- **Search & Filter**:
  - Search by license plate, VIN, make, or model
  - Filter by status (Active/Inactive/In Maintenance)
  - Filter by make
  - Filter by year range
- **Add New Vehicle**: Quick add button opens side panel for vehicle creation
- **Edit Vehicle**: Click any vehicle row to open side panel for editing
- **Delete Vehicle**: Remove vehicles with conflict protection
- **Status Management**: Toggle between Active, Inactive, and Maintenance states

#### Validation & Business Rules
- **Unique Constraints**: License plates and VINs must be unique across the fleet
- **VIN Validation**: Must be exactly 17 characters (no I, O, or Q allowed per standard)
- **Delete Protection**: Vehicles with active bookings cannot be deleted
- **Onboarding/Offboarding Dates**: Track vehicle lifecycle with date validation

---

### 3. Drivers Management

![Drivers](./screenshots/drivers.png)

Complete driver information management system:

#### Features
- **Driver Directory**: Full listing with contact information
- **Search & Filter**:
  - Search by name or email
  - Filter by status (Active/Inactive)
- **Add New Driver**: Side panel form for quick driver creation
- **Edit Driver**: Click any driver to update information
- **Delete Driver**: Remove drivers with protection against active bookings
- **Address Management**: Complete address fields (Line 1, City, State, Country, Zip Code)

#### Validation & Business Rules
- **Email Uniqueness**: Each driver must have a unique email address
- **Delete Protection**: Drivers with active or scheduled bookings cannot be deleted
- **Status Management**: Active/Inactive status affects booking availability
- **Required Fields**: First name, last name, and email are mandatory

---

### 4. Maintenance Management

![Maintenance](./screenshots/maintenance.png)

Sophisticated maintenance scheduling with priority management:

#### Features
- **Maintenance Records**: Complete history of all maintenance activities
- **Priority System**:
  - **Regular Maintenance**: Scheduled routine maintenance
  - **Emergency Maintenance**: Urgent repairs requiring immediate attention
- **Status Tracking**:
  - Scheduled: Maintenance planned but not started
  - In Progress: Currently being worked on
  - Completed: Finished maintenance
  - Cancelled: Maintenance cancelled
- **Search & Filter**:
  - Search by vehicle or maintenance type
  - Filter by priority (Regular/Emergency)
  - Filter by status
- **Quick Actions**:
  - Complete: Mark maintenance as completed
  - Cancel: Cancel scheduled maintenance
  - Edit: Update maintenance details
  - Delete: Remove maintenance records

#### Intelligent Conflict Detection
**Emergency Maintenance Logic**:
When emergency maintenance is scheduled:
1. System searches for all bookings overlapping with the maintenance period
2. Automatically flags conflicting bookings as "attention_required"
3. Displays flagged bookings in the Dashboard's "Attention Required" widget
4. Runs every 5 minutes via automated task

**Booking Creation Logic**:
When creating a booking:
1. Checks for vehicle availability (no overlapping bookings)
2. Checks for driver availability (no double-booking)
3. Checks for regular maintenance conflicts (warns user)
4. Prevents booking if conflicts exist

---

### 5. Bookings Management

![Bookings](./screenshots/bookings.png)

Complete booking lifecycle management:

#### Features
- **Booking Calendar**: View all past, present, and future bookings
- **Search & Filter**:
  - Search by vehicle or driver
  - Filter by status (Scheduled/Active/Completed/Cancelled/Attention Required)
  - Filter by date range
- **Create Booking**: Side panel with vehicle and driver selection
- **Edit Booking**: Update booking details before it starts
- **Cancel Booking**: Cancel bookings with mandatory reason
- **Status Indicators**: Color-coded badges for quick status identification

#### Automated Status Management

**Activation Logic** (Runs every minute):
- Finds all bookings with status "scheduled" where start time has passed
- Automatically transitions them to "active" status
- Ensures bookings reflect current state in real-time

**Completion Logic** (Runs every minute):
- Finds all bookings with status "active" where end time has passed
- Automatically transitions them to "completed" status
- Maintains accurate historical records

#### Triple Conflict Detection
Before creating a booking, the system checks:
1. **Vehicle Conflict**: No overlapping bookings for the same vehicle
2. **Driver Conflict**: Driver not booked elsewhere during the same period
3. **Maintenance Conflict**: Regular maintenance scheduled during booking period
   - Emergency maintenance is handled separately (see Maintenance section)
   - Regular maintenance generates a warning but allows booking

#### Business Rules
- **Booking Dates**: End date/time must be after start date/time
- **Edit Restrictions**: Can only edit bookings in "scheduled" status
- **Cancellation**: Can cancel bookings in "scheduled" or "active" status
- **Delete Protection**: Cannot delete bookings in "active" status

---

## Technical Architecture

### Overview

The Fleet Booking System follows a modern full-stack architecture with clear separation of concerns, RESTful API design, and automated background tasks.

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                        │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  │
│  │ Dashboard │  │ Vehicles  │  │  Drivers  │  │  Bookings │  │
│  └───────────┘  └───────────┘  └───────────┘  └───────────┘  │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │           API Client (Axios) + Type Definitions           │ │
│  └───────────────────────────────────────────────────────────┘ │
└────────────────────────────┬───────────────────────────────────┘
                             │ HTTP/REST
┌────────────────────────────┴───────────────────────────────────┐
│                    Backend (NestJS)                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │          Global Interceptors & Exception Filters         │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌───────────┐  ┌───────────┐  ┌──────────┐  ┌───────────┐   │
│  │ Vehicles  │  │  Drivers  │  │Maintenance│ │  Bookings │   │
│  │  Module   │  │  Module   │  │  Module  │  │  Module   │   │
│  └───────────┘  └───────────┘  └──────────┘  └───────────┘   │
│  ┌───────────┐  ┌──────────────────────────────────────────┐  │
│  │ Dashboard │  │     Tasks Module (Cron Jobs)             │  │
│  │  Module   │  │  - Auto-activate bookings                │  │
│  └───────────┘  │  - Auto-complete bookings                │  │
│                  │  - Flag emergency conflicts              │  │
│                  └──────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │            Prisma ORM (Database Layer)                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬───────────────────────────────────┘
                             │
┌────────────────────────────┴───────────────────────────────────┐
│               PostgreSQL Database (Docker)                      │
│  Tables: Vehicle, Driver, Maintenance, Booking                 │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

#### Backend
- **Framework**: NestJS (Node.js framework with TypeScript)
- **Database**: PostgreSQL 15 with TIMESTAMPTZ (UTC storage)
- **ORM**: Prisma (type-safe database client)
- **Validation**: class-validator (DTO validation)
- **Scheduling**: @nestjs/schedule (cron jobs for automation)
- **Architecture Pattern**: Modular structure with dependency injection

#### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite (fast development and optimized builds)
- **UI Library**: Tailwind CSS (utility-first CSS)
- **Charting**: Recharts (responsive charts and graphs)
- **HTTP Client**: Axios (API communication)
- **Routing**: React Router (client-side routing)

#### Infrastructure
- **Container**: Docker & Docker Compose (PostgreSQL)
- **Development**: Hot reload on both frontend and backend
- **API Style**: RESTful with consistent response format

### Data Model

The system consists of four core entities:

1. **Vehicle**
   - Stores fleet vehicle information
   - Tracks onboarding/offboarding lifecycle
   - Status: Active, Inactive, Maintenance

2. **Driver**
   - Contains driver profiles and contact information
   - Includes complete address information
   - Status: Active, Inactive

3. **Maintenance**
   - Maintenance records with priority levels
   - Priority: Regular, Emergency
   - Status: Scheduled, In Progress, Completed, Cancelled

4. **Booking**
   - Vehicle-driver assignments with time ranges
   - Status: Scheduled, Active, Completed, Attention Required, Cancelled
   - Includes cancellation tracking

**Relationships**:
- One Vehicle → Many Bookings
- One Vehicle → Many Maintenance Records
- One Driver → Many Bookings
- Foreign key constraints prevent orphaned records

### Automated Tasks

The system runs three scheduled tasks for automation:

1. **Activate Bookings** (Every minute)
   - Transitions scheduled bookings to active when start time arrives

2. **Complete Bookings** (Every minute)
   - Transitions active bookings to completed when end time passes

3. **Flag Emergency Conflicts** (Every 5 minutes)
   - Detects bookings conflicting with emergency maintenance
   - Updates booking status to "attention_required"

### API Response Format

All API responses follow a consistent structure:

**Success Response**:
```json
{
  "success": true,
  "data": { /* response data */ }
}
```

**Error Response**:
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "conflicts": [ /* conflict details if applicable */ ]
}
```

### Key Design Decisions

1. **UTC Storage**: All timestamps stored in UTC (TIMESTAMPTZ) for timezone consistency
2. **Side Panel UI**: Quick actions without page navigation for better UX
3. **Soft Deletes**: Not implemented; hard deletes with protection against active relationships
4. **Status Automation**: Automated transitions reduce manual overhead
5. **Conflict Detection**: Multi-level checks prevent booking conflicts
6. **Type Safety**: End-to-end TypeScript for better developer experience

---

## Screenshots

### Dashboard
![Dashboard](./screenshots/dashboard.png)
*Real-time KPIs, attention items, booking trends, and vehicle utilization*

### Vehicles Management
![Vehicles](./screenshots/vehicles.png)
*Complete vehicle fleet with search, filters, and quick actions*

### Drivers Management
![Drivers](./screenshots/drivers.png)
*Driver directory with contact information and status management*

### Maintenance Scheduling
![Maintenance](./screenshots/maintenance.png)
*Maintenance records with priority system and conflict detection*

### Bookings Management
![Bookings](./screenshots/bookings.png)
*Booking lifecycle with automated status transitions and conflict prevention*

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Docker Desktop (for PostgreSQL)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd fleet-booking-system
   ```

2. **Start PostgreSQL with Docker**
   ```bash
   docker-compose up -d
   ```

3. **Set up the Backend**
   ```bash
   cd backend
   npm install

   # Generate Prisma Client
   npx prisma generate

   # Run database migrations
   npx prisma migrate dev --name init

   # Seed the database with sample data
   npx prisma db seed

   # Start the backend server
   npm run start:dev
   ```

4. **Set up the Frontend**
   ```bash
   cd frontend
   npm install

   # Start the development server
   npm run dev
   ```

5. **Access the Application**
   - Frontend: http://localhost:5174
   - Backend API: http://localhost:3000
   - Database (Prisma Studio): `npx prisma studio` (optional)

### Environment Variables

Create a `.env` file in the `backend` directory:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/fleet_booking"
PORT=3000
NODE_ENV=development
```

### Development Commands

**Backend**:
```bash
npm run start:dev      # Start with hot reload
npm run build          # Build for production
npm run start:prod     # Run production build
npx prisma studio      # Open database GUI
npx prisma db seed     # Reseed database
```

**Frontend**:
```bash
npm run dev            # Start development server
npm run build          # Build for production
npm run preview        # Preview production build
```

---

## Project Structure

```
fleet-booking-system/
├── backend/
│   ├── src/
│   │   ├── common/                    # Shared utilities
│   │   │   ├── filters/               # Exception filters
│   │   │   └── interceptors/          # Response interceptors
│   │   ├── database/
│   │   │   ├── prisma.service.ts      # Prisma service
│   │   │   └── database.module.ts
│   │   ├── modules/
│   │   │   ├── vehicles/              # Vehicles CRUD
│   │   │   ├── drivers/               # Drivers CRUD
│   │   │   ├── maintenance/           # Maintenance management
│   │   │   ├── bookings/              # Bookings with conflicts
│   │   │   ├── dashboard/             # Analytics & KPIs
│   │   │   └── tasks/                 # Cron jobs
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma              # Database schema
│   │   └── seed.ts                    # Sample data
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                       # API client
│   │   ├── components/                # Reusable components
│   │   ├── pages/                     # Main pages
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Vehicles.tsx
│   │   │   ├── Drivers.tsx
│   │   │   ├── Maintenance.tsx
│   │   │   └── Bookings.tsx
│   │   ├── types/                     # TypeScript types
│   │   ├── utils/                     # Utility functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── screenshots/                       # Application screenshots
├── docker-compose.yml                 # PostgreSQL container
└── README.md
```

---

## License

Proprietary - Fleet Booking System

---

## Support

For questions or issues, please contact the development team.

---

**Last Updated**: November 2025
**Version**: 1.0.0
**Status**: Production Ready

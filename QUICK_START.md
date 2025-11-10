# Quick Start Guide

Follow these steps to get the Fleet Booking System running on your machine.

## Prerequisites Checklist

- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Docker Desktop installed and **running**

## Step-by-Step Setup

### 1. Start Docker Desktop

**Important**: Make sure Docker Desktop is running before proceeding!

You can verify Docker is running by opening a terminal and running:
```bash
docker ps
```

If Docker is not running, you'll see an error. Start Docker Desktop and wait until it's fully running.

### 2. Start PostgreSQL Database

Navigate to the project root directory and start the database:

```bash
cd "/Users/keerthishankarravikkumar/workspace/Fleet booking system"
docker-compose up -d
```

Verify the database is running:
```bash
docker ps
```

You should see a container named `fleet-booking-postgres` running.

### 3. Run Database Migrations

Navigate to the backend directory:
```bash
cd backend
```

Generate Prisma Client:
```bash
npx prisma generate
```

Create and run the initial migration:
```bash
npx prisma migrate dev --name init
```

This will create all the database tables (vehicle, driver, maintenance, booking).

### 4. Seed the Database with Sample Data

Still in the backend directory, run:
```bash
npx prisma db seed
```

This will populate your database with:
- 10 vehicles (9 active, 1 inactive)
- 15 drivers (14 active, 1 inactive)
- 5 maintenance records
- 8 bookings (6 scheduled, 2 completed)

### 5. Start the Backend Server

```bash
npm run start:dev
```

You should see output indicating the server is running:
```
Fleet Booking API is running on: http://localhost:3000
```

### 6. Test the API

Open a new terminal window and test the vehicles endpoint:

**Get all vehicles:**
```bash
curl http://localhost:3000/api/vehicles
```

**Search for a specific vehicle:**
```bash
curl "http://localhost:3000/api/vehicles?search=toyota"
```

**Filter by status:**
```bash
curl "http://localhost:3000/api/vehicles?status=active"
```

**Create a new vehicle:**
```bash
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "NEW-001",
    "vin": "4T1BF1FK8HU123456",
    "make": "Mazda",
    "model": "CX-5",
    "year": 2024,
    "color": "Red",
    "status": "active"
  }'
```

### 7. View Database in Prisma Studio (Optional)

Open Prisma Studio to visually browse your database:
```bash
cd backend
npx prisma studio
```

This will open a web interface at `http://localhost:5555` where you can view and edit data.

## Common Issues & Solutions

### Issue: "Cannot connect to Docker daemon"
**Solution**: Make sure Docker Desktop is running. Restart Docker Desktop if needed.

### Issue: "Port 5432 already in use"
**Solution**: Another PostgreSQL instance is running. Either:
- Stop the other PostgreSQL instance
- Change the port in `docker-compose.yml` and `.env`

### Issue: "Port 3000 already in use"
**Solution**: Another application is using port 3000. Either:
- Stop that application
- Change the PORT in `backend/.env`

### Issue: Migration fails with "relation already exists"
**Solution**: The database already has tables. Either:
- Drop the database: `docker-compose down -v` then start fresh
- Or use `npx prisma migrate reset` to reset and re-seed

## Next Steps

Once everything is running successfully, you can:

1. **Explore the API** - Test all CRUD operations for vehicles
2. **Review the code** - Check out `backend/src/modules/vehicles/` to understand the structure
3. **Build more modules** - Continue with Drivers, Maintenance, and Bookings
4. **Start the frontend** - Initialize the React frontend to build the UI

## API Testing Tools

Instead of curl, you can use:
- **Thunder Client** (VS Code extension)
- **Postman**
- **Insomnia**
- **HTTPie**

## Stopping the Services

When you're done working:

**Stop the backend:**
- Press `Ctrl+C` in the terminal where the backend is running

**Stop PostgreSQL:**
```bash
docker-compose down
```

**Stop PostgreSQL and delete all data:**
```bash
docker-compose down -v
```

## Directory Structure

```
Fleet booking system/
├── backend/
│   ├── src/
│   │   ├── common/            # Filters, interceptors
│   │   ├── database/          # Prisma service
│   │   └── modules/
│   │       └── vehicles/      # ✅ Complete
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   ├── seed.ts            # Seed data script
│   │   └── migrations/        # Migration history
│   ├── .env                   # Environment variables
│   └── package.json
├── docker-compose.yml         # PostgreSQL container
└── README.md                  # Full documentation
```

## Environment Variables

Located in `backend/.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/fleet_booking"
PORT=3000
NODE_ENV=development
```

## Database Credentials

- **Host**: localhost
- **Port**: 5432
- **Database**: fleet_booking
- **Username**: user
- **Password**: password

## Support

If you encounter issues not covered here, check:
1. **README.md** - Full project documentation
2. **Specification docs** - `Fleet_Booking_Data_Model.md`, etc.
3. **Console output** - Error messages often indicate the problem

---

**Status**: Backend with Vehicles module complete. Ready to test and build remaining features!

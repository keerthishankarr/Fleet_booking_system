# API Examples - Vehicles Module

Complete examples for testing the Vehicles API endpoints.

## Base URL
```
http://localhost:3000/api
```

## Authentication
No authentication required for this prototype.

---

## 1. Get All Vehicles (List)

### Basic List
```bash
curl http://localhost:3000/api/vehicles
```

### With Pagination
```bash
curl "http://localhost:3000/api/vehicles?page=1&limit=10"
```

### Response Format
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": "uuid-here",
        "licensePlate": "ABC-123",
        "vin": "1HGBH41JXMN109186",
        "make": "Toyota",
        "model": "Camry",
        "year": 2022,
        "color": "Silver",
        "status": "active",
        "createdAt": "2025-01-09T08:00:00.000Z",
        "updatedAt": "2025-01-09T08:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 10,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

---

## 2. Search Vehicles

### Search by Make
```bash
curl "http://localhost:3000/api/vehicles?search=toyota"
```

### Search by License Plate
```bash
curl "http://localhost:3000/api/vehicles?search=ABC"
```

### Search by Model
```bash
curl "http://localhost:3000/api/vehicles?search=camry"
```

### Search by VIN
```bash
curl "http://localhost:3000/api/vehicles?search=1HG"
```

The search performs a case-insensitive partial match across:
- License Plate
- VIN
- Make
- Model

---

## 3. Filter Vehicles

### Filter by Status
```bash
# Active vehicles only
curl "http://localhost:3000/api/vehicles?status=active"

# Inactive vehicles only
curl "http://localhost:3000/api/vehicles?status=inactive"
```

### Filter by Make
```bash
curl "http://localhost:3000/api/vehicles?make=Toyota"
```

### Filter by Year Range
```bash
# Vehicles from 2020 to 2023
curl "http://localhost:3000/api/vehicles?yearMin=2020&yearMax=2023"

# Vehicles from 2022 onwards
curl "http://localhost:3000/api/vehicles?yearMin=2022"

# Vehicles up to 2021
curl "http://localhost:3000/api/vehicles?yearMax=2021"
```

### Combined Filters
```bash
# Active Toyota vehicles from 2020-2023
curl "http://localhost:3000/api/vehicles?status=active&make=Toyota&yearMin=2020&yearMax=2023"

# Search for Honda with status filter
curl "http://localhost:3000/api/vehicles?search=honda&status=active"
```

---

## 4. Get Single Vehicle

```bash
curl http://localhost:3000/api/vehicles/{VEHICLE_ID}
```

Replace `{VEHICLE_ID}` with an actual vehicle ID from your database.

### Response Format
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "licensePlate": "ABC-123",
    "vin": "1HGBH41JXMN109186",
    "make": "Toyota",
    "model": "Camry",
    "year": 2022,
    "color": "Silver",
    "status": "active",
    "createdAt": "2025-01-09T08:00:00.000Z",
    "updatedAt": "2025-01-09T08:00:00.000Z",
    "bookings": [],
    "maintenances": []
  }
}
```

---

## 5. Create Vehicle

### Basic Creation
```bash
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "NEW-001",
    "vin": "4T1BF1FK8HU123456",
    "make": "Mazda",
    "model": "CX-5",
    "year": 2024
  }'
```

### With Optional Fields
```bash
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "NEW-002",
    "vin": "1FMCU0GD9JUA12345",
    "make": "Ford",
    "model": "Escape",
    "year": 2024,
    "color": "Blue",
    "status": "active"
  }'
```

### Success Response
```json
{
  "success": true,
  "data": {
    "id": "new-uuid-here",
    "licensePlate": "NEW-001",
    "vin": "4T1BF1FK8HU123456",
    "make": "Mazda",
    "model": "CX-5",
    "year": 2024,
    "color": null,
    "status": "active",
    "createdAt": "2025-01-09T08:30:00.000Z",
    "updatedAt": "2025-01-09T08:30:00.000Z"
  }
}
```

### Validation Error Response
```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "fields": {
    "vin": "VIN must be exactly 17 alphanumeric characters (no I, O, Q)",
    "year": "Year must be at most 2026"
  }
}
```

### Duplicate Error Response
```json
{
  "success": false,
  "error": "License plate already exists",
  "code": "DUPLICATE_LICENSE_PLATE",
  "fields": {
    "licensePlate": "License plate already exists"
  }
}
```

---

## 6. Update Vehicle

### Update Single Field
```bash
curl -X PATCH http://localhost:3000/api/vehicles/{VEHICLE_ID} \
  -H "Content-Type: application/json" \
  -d '{
    "status": "inactive"
  }'
```

### Update Multiple Fields
```bash
curl -X PATCH http://localhost:3000/api/vehicles/{VEHICLE_ID} \
  -H "Content-Type: application/json" \
  -d '{
    "color": "Red",
    "year": 2023
  }'
```

### Update All Fields
```bash
curl -X PATCH http://localhost:3000/api/vehicles/{VEHICLE_ID} \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "UPD-001",
    "vin": "5YJSA1E14HF111111",
    "make": "Tesla",
    "model": "Model 3",
    "year": 2024,
    "color": "White",
    "status": "active"
  }'
```

---

## 7. Delete Vehicle

```bash
curl -X DELETE http://localhost:3000/api/vehicles/{VEHICLE_ID}
```

### Success Response
```json
{
  "success": true,
  "data": {
    "message": "Vehicle deleted successfully"
  }
}
```

### Error: Vehicle Has Bookings
```json
{
  "success": false,
  "error": "Cannot delete vehicle with 2 active or scheduled booking(s)",
  "code": "VEHICLE_HAS_BOOKINGS"
}
```

### Error: Vehicle Not Found
```json
{
  "success": false,
  "error": "Vehicle not found",
  "code": "VEHICLE_NOT_FOUND"
}
```

---

## Testing Scenarios

### Scenario 1: Complete CRUD Flow
```bash
# 1. Create a vehicle
VEHICLE_ID=$(curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "TEST-123",
    "vin": "1HGBH41JXMN999999",
    "make": "Honda",
    "model": "Civic",
    "year": 2024
  }' | jq -r '.data.id')

echo "Created vehicle: $VEHICLE_ID"

# 2. Get the vehicle
curl http://localhost:3000/api/vehicles/$VEHICLE_ID

# 3. Update the vehicle
curl -X PATCH http://localhost:3000/api/vehicles/$VEHICLE_ID \
  -H "Content-Type: application/json" \
  -d '{"color": "Blue"}'

# 4. List all vehicles
curl http://localhost:3000/api/vehicles

# 5. Delete the vehicle
curl -X DELETE http://localhost:3000/api/vehicles/$VEHICLE_ID
```

### Scenario 2: Test Validation Errors
```bash
# Invalid VIN (too short)
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "ERR-001",
    "vin": "TOOSHORT",
    "make": "Toyota",
    "model": "Corolla",
    "year": 2024
  }'

# Invalid VIN (contains I, O, Q)
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "ERR-002",
    "vin": "1HGBH41JXMN1O9I86",
    "make": "Toyota",
    "model": "Corolla",
    "year": 2024
  }'

# Invalid year (future)
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "ERR-003",
    "vin": "1HGBH41JXMN109999",
    "make": "Toyota",
    "model": "Corolla",
    "year": 2030
  }'
```

### Scenario 3: Test Duplicate Detection
```bash
# Create first vehicle
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "DUP-001",
    "vin": "1HGBH41JXMN888888",
    "make": "Toyota",
    "model": "Corolla",
    "year": 2024
  }'

# Try to create with same license plate (should fail)
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "DUP-001",
    "vin": "1HGBH41JXMN777777",
    "make": "Honda",
    "model": "Accord",
    "year": 2024
  }'

# Try to create with same VIN (should fail)
curl -X POST http://localhost:3000/api/vehicles \
  -H "Content-Type: application/json" \
  -d '{
    "licensePlate": "DUP-002",
    "vin": "1HGBH41JXMN888888",
    "make": "Honda",
    "model": "Accord",
    "year": 2024
  }'
```

---

## Using with Postman

1. Import this collection into Postman
2. Create an environment variable: `baseUrl = http://localhost:3000/api`
3. Create an environment variable: `vehicleId` (will be set dynamically)
4. Use `{{baseUrl}}` and `{{vehicleId}}` in your requests

---

## Using with Thunder Client (VS Code)

1. Install Thunder Client extension in VS Code
2. Create a new collection called "Fleet Booking API"
3. Add requests using the examples above
4. Set environment variable: `baseUrl = http://localhost:3000/api`

---

## Response Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success (GET, PATCH) | Vehicle retrieved/updated |
| 201 | Created (POST) | Vehicle created |
| 400 | Bad Request | Validation error |
| 404 | Not Found | Vehicle doesn't exist |
| 409 | Conflict | Duplicate license plate/VIN |
| 500 | Server Error | Database connection issue |

---

## Field Validation Summary

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| licensePlate | string | ✅ | Max 20 chars, alphanumeric + hyphens, unique |
| vin | string | ✅ | Exactly 17 chars, no I/O/Q, unique |
| make | string | ✅ | Max 50 chars, letters + spaces |
| model | string | ✅ | Max 50 chars |
| year | number | ✅ | 1900 to current year + 1 |
| color | string | ❌ | Max 30 chars, letters + spaces |
| status | enum | ❌ | 'active' or 'inactive' (default: active) |

---

## Next Steps

Once the backend is running and these endpoints are working:
1. Build the Drivers module (similar structure)
2. Build the Maintenance module (with priority logic)
3. Build the Bookings module (with conflict detection)
4. Create the React frontend to consume these APIs

---

**Note**: Make sure to start Docker and run migrations before testing these endpoints!

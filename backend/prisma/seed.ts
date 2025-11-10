import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('Clearing existing data...');
  await prisma.booking.deleteMany();
  await prisma.maintenance.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.driver.deleteMany();

  // Seed Vehicles
  console.log('Seeding vehicles...');
  const baseDate = new Date('2024-01-01'); // Base date for onboarding
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        licensePlate: 'ABC-123',
        vin: '1HGBH41JXMN109186',
        make: 'Toyota',
        model: 'Camry',
        year: 2022,
        color: 'Silver',
        onboardingDate: new Date('2024-01-15'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'XYZ-789',
        vin: '2T1BURHE0JC999999',
        make: 'Honda',
        model: 'Accord',
        year: 2021,
        color: 'Black',
        onboardingDate: new Date('2024-02-01'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'DEF-456',
        vin: '5YJSA1E14HF000001',
        make: 'Tesla',
        model: 'Model S',
        year: 2023,
        color: 'White',
        onboardingDate: new Date('2024-03-10'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'GHI-321',
        vin: '3VW2B7AJ9KM123456',
        make: 'Volkswagen',
        model: 'Jetta',
        year: 2020,
        color: 'Blue',
        onboardingDate: new Date('2024-01-20'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'JKL-654',
        vin: '1FTFW1ET5EKE12345',
        make: 'Ford',
        model: 'F-150',
        year: 2022,
        color: 'Red',
        onboardingDate: new Date('2024-04-05'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'MNO-987',
        vin: '2C4RDGCG8FR123456',
        make: 'Dodge',
        model: 'Caravan',
        year: 2019,
        color: 'Gray',
        onboardingDate: new Date('2023-12-01'),
        offboardingDate: new Date('2024-10-15'),
        status: 'inactive',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'PQR-246',
        vin: 'WBAJF7C56GK123456',
        make: 'BMW',
        model: '3 Series',
        year: 2021,
        color: 'Black',
        onboardingDate: new Date('2024-02-20'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'STU-135',
        vin: 'WAUZZZ8V8JA123456',
        make: 'Audi',
        model: 'A4',
        year: 2020,
        color: 'White',
        onboardingDate: new Date('2024-05-01'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'VWX-864',
        vin: 'JTHBK1GG1G2123456',
        make: 'Lexus',
        model: 'ES 350',
        year: 2023,
        color: 'Silver',
        onboardingDate: new Date('2024-06-15'),
        status: 'active',
      },
    }),
    prisma.vehicle.create({
      data: {
        licensePlate: 'YZA-753',
        vin: 'KM8J3CA46JU123456',
        make: 'Hyundai',
        model: 'Tucson',
        year: 2021,
        color: 'Blue',
        onboardingDate: new Date('2024-03-25'),
        status: 'active',
      },
    }),
  ]);

  console.log(`Created ${vehicles.length} vehicles`);

  // Seed Drivers
  console.log('Seeding drivers...');
  const drivers = await Promise.all([
    prisma.driver.create({
      data: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1-555-0101',
        addressLine1: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
        country: 'United States',
        zipCode: '94102',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+1-555-0102',
        addressLine1: '456 Oak Ave',
        city: 'Los Angeles',
        state: 'CA',
        country: 'United States',
        zipCode: '90001',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Bob',
        lastName: 'Johnson',
        email: 'bob.johnson@example.com',
        phone: '+1-555-0103',
        addressLine1: '789 Pine Rd',
        city: 'San Diego',
        state: 'CA',
        country: 'United States',
        zipCode: '92101',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Alice',
        lastName: 'Williams',
        email: 'alice.williams@example.com',
        phone: '+1-555-0104',
        addressLine1: '321 Elm St',
        city: 'Sacramento',
        state: 'CA',
        country: 'United States',
        zipCode: '95814',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Charlie',
        lastName: 'Brown',
        email: 'charlie.brown@example.com',
        phone: '+1-555-0105',
        addressLine1: '654 Maple Dr',
        city: 'San Jose',
        state: 'CA',
        country: 'United States',
        zipCode: '95110',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Diana',
        lastName: 'Davis',
        email: 'diana.davis@example.com',
        phone: '+1-555-0106',
        addressLine1: '987 Cedar Ln',
        city: 'Oakland',
        state: 'CA',
        country: 'United States',
        zipCode: '94601',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Edward',
        lastName: 'Miller',
        email: 'edward.miller@example.com',
        phone: '+1-555-0107',
        addressLine1: '246 Birch Way',
        city: 'Fresno',
        state: 'CA',
        country: 'United States',
        zipCode: '93650',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Fiona',
        lastName: 'Wilson',
        email: 'fiona.wilson@example.com',
        phone: '+1-555-0108',
        addressLine1: '135 Spruce Ct',
        city: 'Long Beach',
        state: 'CA',
        country: 'United States',
        zipCode: '90801',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'George',
        lastName: 'Moore',
        email: 'george.moore@example.com',
        phone: '+1-555-0109',
        addressLine1: '864 Willow St',
        city: 'Santa Ana',
        state: 'CA',
        country: 'United States',
        zipCode: '92701',
        status: 'inactive',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Hannah',
        lastName: 'Taylor',
        email: 'hannah.taylor@example.com',
        phone: '+1-555-0110',
        addressLine1: '753 Ash Blvd',
        city: 'Anaheim',
        state: 'CA',
        country: 'United States',
        zipCode: '92801',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Ian',
        lastName: 'Anderson',
        email: 'ian.anderson@example.com',
        phone: '+1-555-0111',
        addressLine1: '159 Palm Ave',
        city: 'Riverside',
        state: 'CA',
        country: 'United States',
        zipCode: '92501',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Julia',
        lastName: 'Thomas',
        email: 'julia.thomas@example.com',
        phone: '+1-555-0112',
        addressLine1: '357 Fir St',
        city: 'Stockton',
        state: 'CA',
        country: 'United States',
        zipCode: '95201',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Kevin',
        lastName: 'Jackson',
        email: 'kevin.jackson@example.com',
        phone: '+1-555-0113',
        addressLine1: '951 Redwood Dr',
        city: 'Bakersfield',
        state: 'CA',
        country: 'United States',
        zipCode: '93301',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Laura',
        lastName: 'White',
        email: 'laura.white@example.com',
        phone: '+1-555-0114',
        addressLine1: '753 Sequoia Way',
        city: 'Modesto',
        state: 'CA',
        country: 'United States',
        zipCode: '95350',
        status: 'active',
      },
    }),
    prisma.driver.create({
      data: {
        firstName: 'Michael',
        lastName: 'Harris',
        email: 'michael.harris@example.com',
        phone: '+1-555-0115',
        addressLine1: '852 Cypress Ln',
        city: 'Chula Vista',
        state: 'CA',
        country: 'United States',
        zipCode: '91910',
        status: 'active',
      },
    }),
  ]);

  console.log(`Created ${drivers.length} drivers`);

  // Seed Maintenance
  console.log('Seeding maintenance records...');
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfterTomorrow = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const maintenanceRecords = await Promise.all([
    prisma.maintenance.create({
      data: {
        vehicleId: vehicles[0].id,
        maintenanceType: 'Oil Change',
        priority: 'regular',
        description: 'Regular 5000-mile oil change service',
        startDatetime: tomorrow,
        endDatetime: new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000), // 2 hours later
        status: 'scheduled',
      },
    }),
    prisma.maintenance.create({
      data: {
        vehicleId: vehicles[1].id,
        maintenanceType: 'Tire Rotation',
        priority: 'regular',
        description: 'Regular tire rotation and balance',
        startDatetime: dayAfterTomorrow,
        endDatetime: new Date(dayAfterTomorrow.getTime() + 1.5 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.maintenance.create({
      data: {
        vehicleId: vehicles[2].id,
        maintenanceType: 'Brake Inspection',
        priority: 'regular',
        description: 'Annual brake system inspection',
        startDatetime: new Date(now.getTime() + 72 * 60 * 60 * 1000), // 3 days from now
        endDatetime: new Date(now.getTime() + 75 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.maintenance.create({
      data: {
        vehicleId: vehicles[3].id,
        maintenanceType: 'Battery Replacement',
        priority: 'regular',
        description: 'Replace aging battery',
        startDatetime: new Date(now.getTime() + 96 * 60 * 60 * 1000), // 4 days from now
        endDatetime: new Date(now.getTime() + 98 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.maintenance.create({
      data: {
        vehicleId: vehicles[4].id,
        maintenanceType: 'Air Filter Replacement',
        priority: 'regular',
        description: 'Replace cabin and engine air filters',
        startDatetime: new Date(now.getTime() + 120 * 60 * 60 * 1000), // 5 days from now
        endDatetime: new Date(now.getTime() + 122 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
  ]);

  console.log(`Created ${maintenanceRecords.length} maintenance records`);

  // Seed Bookings
  console.log('Seeding bookings...');
  const futureDate1 = new Date(now.getTime() + 168 * 60 * 60 * 1000); // 7 days from now
  const futureDate2 = new Date(now.getTime() + 240 * 60 * 60 * 1000); // 10 days from now
  const futureDate3 = new Date(now.getTime() + 336 * 60 * 60 * 1000); // 14 days from now

  const bookings = await Promise.all([
    prisma.booking.create({
      data: {
        vehicleId: vehicles[6].id,
        driverId: drivers[0].id,
        startDatetime: futureDate1,
        endDatetime: new Date(futureDate1.getTime() + 4 * 60 * 60 * 1000), // 4 hours
        status: 'scheduled',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[7].id,
        driverId: drivers[1].id,
        startDatetime: futureDate1,
        endDatetime: new Date(futureDate1.getTime() + 6 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[8].id,
        driverId: drivers[2].id,
        startDatetime: futureDate2,
        endDatetime: new Date(futureDate2.getTime() + 3 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[9].id,
        driverId: drivers[3].id,
        startDatetime: futureDate2,
        endDatetime: new Date(futureDate2.getTime() + 5 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[6].id,
        driverId: drivers[4].id,
        startDatetime: futureDate3,
        endDatetime: new Date(futureDate3.getTime() + 8 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[7].id,
        driverId: drivers[5].id,
        startDatetime: futureDate3,
        endDatetime: new Date(futureDate3.getTime() + 4 * 60 * 60 * 1000),
        status: 'scheduled',
      },
    }),
    // Some completed bookings for history
    prisma.booking.create({
      data: {
        vehicleId: vehicles[0].id,
        driverId: drivers[0].id,
        startDatetime: new Date(now.getTime() - 48 * 60 * 60 * 1000), // 2 days ago
        endDatetime: new Date(now.getTime() - 44 * 60 * 60 * 1000),
        status: 'completed',
      },
    }),
    prisma.booking.create({
      data: {
        vehicleId: vehicles[1].id,
        driverId: drivers[1].id,
        startDatetime: new Date(now.getTime() - 72 * 60 * 60 * 1000), // 3 days ago
        endDatetime: new Date(now.getTime() - 68 * 60 * 60 * 1000),
        status: 'completed',
      },
    }),
  ]);

  console.log(`Created ${bookings.length} bookings`);

  console.log('\n✅ Database seeding completed successfully!');
  console.log('\nSummary:');
  console.log(`- ${vehicles.length} vehicles`);
  console.log(`- ${drivers.length} drivers`);
  console.log(`- ${maintenanceRecords.length} maintenance records`);
  console.log(`- ${bookings.length} bookings`);
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

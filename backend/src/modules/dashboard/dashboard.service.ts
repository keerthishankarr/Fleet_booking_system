import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getKpis() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    // Total vehicles count
    const totalVehicles = await this.prisma.vehicle.count();

    // Active drivers count
    const activeDrivers = await this.prisma.driver.count({
      where: { status: 'active' },
    });

    // Bookings today count
    const bookingsToday = await this.prisma.booking.count({
      where: {
        startDatetime: {
          gte: todayStart,
          lt: todayEnd,
        },
      },
    });

    // Vehicles in maintenance count
    const vehiclesInMaintenance = await this.prisma.maintenance.count({
      where: {
        status: { in: ['scheduled', 'in_progress'] },
      },
    });

    return {
      totalVehicles,
      activeDrivers,
      bookingsToday,
      vehiclesInMaintenance,
    };
  }

  async getAttentionRequired() {
    const now = new Date();

    // Get bookings requiring attention
    const bookingsNeedingAttention = await this.prisma.booking.findMany({
      where: {
        status: 'attention_required',
      },
      orderBy: { startDatetime: 'asc' },
      take: 10,
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
          },
        },
        driver: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Get emergency maintenance
    const emergencyMaintenance = await this.prisma.maintenance.findMany({
      where: {
        priority: 'emergency',
        status: { in: ['scheduled', 'in_progress'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
          },
        },
      },
    });

    // Get overdue bookings (active bookings past their endDatetime)
    const overdueBookings = await this.prisma.booking.findMany({
      where: {
        status: 'active',
        endDatetime: {
          lt: now,
        },
      },
      orderBy: { endDatetime: 'asc' },
      take: 10,
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
          },
        },
        driver: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return {
      bookingsNeedingAttention: bookingsNeedingAttention.map((b) => ({
        id: b.id,
        type: 'booking',
        status: b.status,
        startDatetime: b.startDatetime,
        endDatetime: b.endDatetime,
        vehicle: `${b.vehicle.make} ${b.vehicle.model} (${b.vehicle.licensePlate})`,
        driver: `${b.driver.firstName} ${b.driver.lastName}`,
      })),
      emergencyMaintenance: emergencyMaintenance.map((m) => ({
        id: m.id,
        type: 'maintenance',
        priority: m.priority,
        status: m.status,
        maintenanceType: m.maintenanceType,
        vehicle: `${m.vehicle.make} ${m.vehicle.model} (${m.vehicle.licensePlate})`,
        description: m.description,
        startDatetime: m.startDatetime,
        endDatetime: m.endDatetime,
      })),
      overdueBookings: overdueBookings.map((b) => ({
        id: b.id,
        type: 'overdue_booking',
        status: b.status,
        startDatetime: b.startDatetime,
        endDatetime: b.endDatetime,
        vehicle: `${b.vehicle.make} ${b.vehicle.model} (${b.vehicle.licensePlate})`,
        driver: `${b.driver.firstName} ${b.driver.lastName}`,
        minutesOverdue: Math.floor((now.getTime() - b.endDatetime.getTime()) / 60000),
      })),
    };
  }

  async getUpcomingBookings() {
    const now = new Date();
    const next7Days = new Date(now);
    next7Days.setDate(next7Days.getDate() + 7);

    const upcomingBookings = await this.prisma.booking.findMany({
      where: {
        status: { in: ['scheduled', 'active'] },
        startDatetime: {
          gte: now,
          lte: next7Days,
        },
      },
      orderBy: { startDatetime: 'asc' },
      take: 20,
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
            year: true,
          },
        },
        driver: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return upcomingBookings.map((b) => ({
      id: b.id,
      status: b.status,
      startDatetime: b.startDatetime,
      endDatetime: b.endDatetime,
      vehicle: {
        info: `${b.vehicle.make} ${b.vehicle.model} ${b.vehicle.year}`,
        licensePlate: b.vehicle.licensePlate,
      },
      driver: {
        name: `${b.driver.firstName} ${b.driver.lastName}`,
        email: b.driver.email,
        phone: b.driver.phone,
      },
    }));
  }

  async getVehicleUtilization() {
    const now = new Date();
    const last30Days = new Date(now);
    last30Days.setDate(last30Days.getDate() - 30);

    // Get all vehicles
    const allVehicles = await this.prisma.vehicle.findMany({
      select: {
        id: true,
        licensePlate: true,
        make: true,
        model: true,
        status: true,
      },
    });

    // Get booking hours for each vehicle in the last 30 days
    const vehicleUtilization = await Promise.all(
      allVehicles.map(async (vehicle) => {
        const bookings = await this.prisma.booking.findMany({
          where: {
            vehicleId: vehicle.id,
            status: { in: ['completed', 'active'] },
            startDatetime: {
              gte: last30Days,
            },
          },
          select: {
            startDatetime: true,
            endDatetime: true,
          },
        });

        // Calculate total hours booked
        const totalHours = bookings.reduce((sum, booking) => {
          const duration =
            (booking.endDatetime.getTime() - booking.startDatetime.getTime()) /
            (1000 * 60 * 60);
          return sum + duration;
        }, 0);

        // Calculate utilization percentage (assuming 8 hours/day * 30 days = 240 hours max)
        const maxHours = 240;
        const utilizationPercentage = Math.min(
          100,
          Math.round((totalHours / maxHours) * 100),
        );

        return {
          vehicleId: vehicle.id,
          licensePlate: vehicle.licensePlate,
          vehicle: `${vehicle.make} ${vehicle.model}`,
          status: vehicle.status,
          totalBookings: bookings.length,
          totalHoursBooked: Math.round(totalHours * 10) / 10,
          utilizationPercentage,
        };
      }),
    );

    // Sort by utilization percentage descending
    vehicleUtilization.sort(
      (a, b) => b.utilizationPercentage - a.utilizationPercentage,
    );

    return vehicleUtilization;
  }

  async getBookingStatistics(range: 'last7' | 'last30' | 'next7' | 'next30') {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let startDate: Date;
    let endDate: Date;

    // Determine date range based on filter
    switch (range) {
      case 'last7':
        startDate = new Date(startOfToday);
        startDate.setDate(startDate.getDate() - 7);
        endDate = new Date(startOfToday);
        endDate.setDate(endDate.getDate() + 1); // Include today
        break;
      case 'last30':
        startDate = new Date(startOfToday);
        startDate.setDate(startDate.getDate() - 30);
        endDate = new Date(startOfToday);
        endDate.setDate(endDate.getDate() + 1); // Include today
        break;
      case 'next7':
        startDate = new Date(startOfToday);
        endDate = new Date(startOfToday);
        endDate.setDate(endDate.getDate() + 7);
        break;
      case 'next30':
        startDate = new Date(startOfToday);
        endDate = new Date(startOfToday);
        endDate.setDate(endDate.getDate() + 30);
        break;
    }

    // Get all bookings that overlap with the date range
    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: ['scheduled', 'active', 'completed'] },
        // Booking overlaps with date range
        OR: [
          {
            // Booking starts within range
            startDatetime: {
              gte: startDate,
              lt: endDate,
            },
          },
          {
            // Booking ends within range
            endDatetime: {
              gt: startDate,
              lte: endDate,
            },
          },
          {
            // Booking spans entire range
            AND: [
              { startDatetime: { lte: startDate } },
              { endDatetime: { gte: endDate } },
            ],
          },
        ],
      },
      select: {
        startDatetime: true,
        endDatetime: true,
      },
    });

    // Count bookings per day
    const bookingsByDate = new Map<string, number>();

    // Initialize all dates in range with 0
    const currentDate = new Date(startDate);
    while (currentDate < endDate) {
      const dateKey = currentDate.toISOString().split('T')[0];
      bookingsByDate.set(dateKey, 0);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count bookings on each day they span
    for (const booking of bookings) {
      const bookingStart = new Date(booking.startDatetime);
      const bookingEnd = new Date(booking.endDatetime);

      // Iterate through each day the booking spans
      const currentBookingDate = new Date(
        bookingStart.getFullYear(),
        bookingStart.getMonth(),
        bookingStart.getDate()
      );

      const bookingEndDate = new Date(
        bookingEnd.getFullYear(),
        bookingEnd.getMonth(),
        bookingEnd.getDate()
      );

      while (currentBookingDate <= bookingEndDate) {
        const dateKey = currentBookingDate.toISOString().split('T')[0];

        // Only count if this date is within our range
        if (bookingsByDate.has(dateKey)) {
          bookingsByDate.set(dateKey, (bookingsByDate.get(dateKey) || 0) + 1);
        }

        currentBookingDate.setDate(currentBookingDate.getDate() + 1);
      }
    }

    // Convert to array format for chart
    return Array.from(bookingsByDate.entries())
      .map(([date, count]) => ({
        date,
        count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

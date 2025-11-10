import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { QueryBookingDto } from './dto/query-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createBookingDto: CreateBookingDto) {
    const { vehicleId, driverId, startDatetime, endDatetime, status, ...rest } =
      createBookingDto;

    // Validate datetimes
    const start = new Date(startDatetime);
    const end = new Date(endDatetime);

    if (start >= end) {
      throw new BadRequestException({
        message: 'End datetime must be after start datetime',
        code: 'INVALID_DATE_RANGE',
      });
    }

    // Validate vehicle exists and is active
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException({
        message: 'Vehicle not found',
        code: 'VEHICLE_NOT_FOUND',
      });
    }

    if (vehicle.status !== 'active') {
      throw new BadRequestException({
        message: 'Vehicle is not active',
        code: 'VEHICLE_INACTIVE',
      });
    }

    // Validate driver exists and is active
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException({
        message: 'Driver not found',
        code: 'DRIVER_NOT_FOUND',
      });
    }

    if (driver.status !== 'active') {
      throw new BadRequestException({
        message: 'Driver is not active',
        code: 'DRIVER_INACTIVE',
      });
    }

    // Check for vehicle conflicts (with other bookings)
    const vehicleConflicts = await this.prisma.booking.findMany({
      where: {
        vehicleId,
        status: { in: ['scheduled', 'active'] },
        OR: [
          {
            startDatetime: {
              gte: start,
              lt: end,
            },
          },
          {
            endDatetime: {
              gt: start,
              lte: end,
            },
          },
          {
            AND: [
              { startDatetime: { lte: start } },
              { endDatetime: { gte: end } },
            ],
          },
        ],
      },
    });

    if (vehicleConflicts.length > 0) {
      throw new ConflictException({
        message: `Vehicle has ${vehicleConflicts.length} conflicting booking(s)`,
        code: 'VEHICLE_CONFLICT',
        conflicts: vehicleConflicts.map((b) => ({
          id: b.id,
          startDatetime: b.startDatetime,
          endDatetime: b.endDatetime,
        })),
      });
    }

    // Check for driver conflicts (with other bookings)
    const driverConflicts = await this.prisma.booking.findMany({
      where: {
        driverId,
        status: { in: ['scheduled', 'active'] },
        OR: [
          {
            startDatetime: {
              gte: start,
              lt: end,
            },
          },
          {
            endDatetime: {
              gt: start,
              lte: end,
            },
          },
          {
            AND: [
              { startDatetime: { lte: start } },
              { endDatetime: { gte: end } },
            ],
          },
        ],
      },
    });

    if (driverConflicts.length > 0) {
      throw new ConflictException({
        message: `Driver has ${driverConflicts.length} conflicting booking(s)`,
        code: 'DRIVER_CONFLICT',
        conflicts: driverConflicts.map((b) => ({
          id: b.id,
          startDatetime: b.startDatetime,
          endDatetime: b.endDatetime,
        })),
      });
    }

    // Check for maintenance conflicts (regular maintenance during booking time)
    const maintenanceConflicts = await this.prisma.maintenance.findMany({
      where: {
        vehicleId,
        priority: 'regular',
        status: { in: ['scheduled', 'in_progress'] },
        AND: [
          { startDatetime: { not: null } },
          { endDatetime: { not: null } },
        ],
        OR: [
          {
            startDatetime: {
              gte: start,
              lt: end,
            },
          },
          {
            endDatetime: {
              gt: start,
              lte: end,
            },
          },
          {
            AND: [
              { startDatetime: { lte: start } },
              { endDatetime: { gte: end } },
            ],
          },
        ],
      },
    });

    if (maintenanceConflicts.length > 0) {
      throw new ConflictException({
        message: `Vehicle has ${maintenanceConflicts.length} conflicting maintenance schedule(s)`,
        code: 'MAINTENANCE_CONFLICT',
        conflicts: maintenanceConflicts.map((m) => ({
          id: m.id,
          maintenanceType: m.maintenanceType,
          priority: m.priority,
          startDatetime: m.startDatetime,
          endDatetime: m.endDatetime,
        })),
      });
    }

    // Create booking
    const finalStatus = status || 'scheduled';

    const booking = await this.prisma.booking.create({
      data: {
        vehicleId,
        driverId,
        startDatetime: start,
        endDatetime: end,
        status: finalStatus,
        ...rest,
      },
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

    return booking;
  }

  async findAll(query: QueryBookingDto) {
    const {
      search,
      vehicleId,
      driverId,
      status,
      page = 1,
      limit = 50,
      sortBy = 'startDatetime',
      sortOrder = 'desc',
    } = query;

    // Build where clause
    const where: Prisma.BookingWhereInput = {};

    // Search filter (search across vehicle and driver names)
    if (search) {
      where.OR = [
        {
          vehicle: {
            OR: [
              { make: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
              { licensePlate: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
        {
          driver: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    if (vehicleId) {
      where.vehicleId = vehicleId;
    }

    if (driverId) {
      where.driverId = driverId;
    }

    if (status) {
      where.status = status;
    }

    // Build orderBy clause
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    // Get total count
    const total = await this.prisma.booking.count({ where });

    // Get paginated results
    const bookings = await this.prisma.booking.findMany({
      where,
      orderBy,
      skip: (page - 1) * Math.min(limit, 100),
      take: Math.min(limit, 100),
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

    const totalPages = Math.ceil(total / Math.min(limit, 100));

    return {
      data: bookings,
      pagination: {
        page,
        limit: Math.min(limit, 100),
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async findOne(id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        vehicle: {
          select: {
            id: true,
            licensePlate: true,
            make: true,
            model: true,
            year: true,
            status: true,
          },
        },
        driver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            status: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException({
        message: 'Booking not found',
        code: 'BOOKING_NOT_FOUND',
      });
    }

    return booking;
  }

  async update(id: string, updateBookingDto: UpdateBookingDto) {
    // Check if booking exists
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException({
        message: 'Booking not found',
        code: 'BOOKING_NOT_FOUND',
      });
    }

    const {
      vehicleId,
      driverId,
      startDatetime,
      endDatetime,
      status,
      ...rest
    } = updateBookingDto;

    // Validate datetimes if provided
    const finalStartDatetime = startDatetime
      ? new Date(startDatetime)
      : existing.startDatetime;
    const finalEndDatetime = endDatetime
      ? new Date(endDatetime)
      : existing.endDatetime;

    if (finalStartDatetime >= finalEndDatetime) {
      throw new BadRequestException({
        message: 'End datetime must be after start datetime',
        code: 'INVALID_DATE_RANGE',
      });
    }

    // Validate vehicle if being changed
    if (vehicleId && vehicleId !== existing.vehicleId) {
      const vehicle = await this.prisma.vehicle.findUnique({
        where: { id: vehicleId },
      });

      if (!vehicle) {
        throw new NotFoundException({
          message: 'Vehicle not found',
          code: 'VEHICLE_NOT_FOUND',
        });
      }

      if (vehicle.status !== 'active') {
        throw new BadRequestException({
          message: 'Vehicle is not active',
          code: 'VEHICLE_INACTIVE',
        });
      }
    }

    // Validate driver if being changed
    if (driverId && driverId !== existing.driverId) {
      const driver = await this.prisma.driver.findUnique({
        where: { id: driverId },
      });

      if (!driver) {
        throw new NotFoundException({
          message: 'Driver not found',
          code: 'DRIVER_NOT_FOUND',
        });
      }

      if (driver.status !== 'active') {
        throw new BadRequestException({
          message: 'Driver is not active',
          code: 'DRIVER_INACTIVE',
        });
      }
    }

    // Check for vehicle conflicts (excluding current booking)
    const finalVehicleId = vehicleId || existing.vehicleId;
    const vehicleConflicts = await this.prisma.booking.findMany({
      where: {
        id: { not: id },
        vehicleId: finalVehicleId,
        status: { in: ['scheduled', 'active'] },
        OR: [
          {
            startDatetime: {
              gte: finalStartDatetime,
              lt: finalEndDatetime,
            },
          },
          {
            endDatetime: {
              gt: finalStartDatetime,
              lte: finalEndDatetime,
            },
          },
          {
            AND: [
              { startDatetime: { lte: finalStartDatetime } },
              { endDatetime: { gte: finalEndDatetime } },
            ],
          },
        ],
      },
    });

    if (vehicleConflicts.length > 0) {
      throw new ConflictException({
        message: `Vehicle has ${vehicleConflicts.length} conflicting booking(s)`,
        code: 'VEHICLE_CONFLICT',
        conflicts: vehicleConflicts.map((b) => ({
          id: b.id,
          startDatetime: b.startDatetime,
          endDatetime: b.endDatetime,
        })),
      });
    }

    // Check for driver conflicts (excluding current booking)
    const finalDriverId = driverId || existing.driverId;
    const driverConflicts = await this.prisma.booking.findMany({
      where: {
        id: { not: id },
        driverId: finalDriverId,
        status: { in: ['scheduled', 'active'] },
        OR: [
          {
            startDatetime: {
              gte: finalStartDatetime,
              lt: finalEndDatetime,
            },
          },
          {
            endDatetime: {
              gt: finalStartDatetime,
              lte: finalEndDatetime,
            },
          },
          {
            AND: [
              { startDatetime: { lte: finalStartDatetime } },
              { endDatetime: { gte: finalEndDatetime } },
            ],
          },
        ],
      },
    });

    if (driverConflicts.length > 0) {
      throw new ConflictException({
        message: `Driver has ${driverConflicts.length} conflicting booking(s)`,
        code: 'DRIVER_CONFLICT',
        conflicts: driverConflicts.map((b) => ({
          id: b.id,
          startDatetime: b.startDatetime,
          endDatetime: b.endDatetime,
        })),
      });
    }

    // Check for maintenance conflicts
    const maintenanceConflicts = await this.prisma.maintenance.findMany({
      where: {
        vehicleId: finalVehicleId,
        priority: 'regular',
        status: { in: ['scheduled', 'in_progress'] },
        AND: [
          { startDatetime: { not: null } },
          { endDatetime: { not: null } },
        ],
        OR: [
          {
            startDatetime: {
              gte: finalStartDatetime,
              lt: finalEndDatetime,
            },
          },
          {
            endDatetime: {
              gt: finalStartDatetime,
              lte: finalEndDatetime,
            },
          },
          {
            AND: [
              { startDatetime: { lte: finalStartDatetime } },
              { endDatetime: { gte: finalEndDatetime } },
            ],
          },
        ],
      },
    });

    if (maintenanceConflicts.length > 0) {
      throw new ConflictException({
        message: `Vehicle has ${maintenanceConflicts.length} conflicting maintenance schedule(s)`,
        code: 'MAINTENANCE_CONFLICT',
        conflicts: maintenanceConflicts.map((m) => ({
          id: m.id,
          maintenanceType: m.maintenanceType,
          priority: m.priority,
          startDatetime: m.startDatetime,
          endDatetime: m.endDatetime,
        })),
      });
    }

    // Build update data
    const updateData: any = { ...rest };

    if (vehicleId) updateData.vehicleId = vehicleId;
    if (driverId) updateData.driverId = driverId;
    if (status) updateData.status = status;
    if (startDatetime !== undefined)
      updateData.startDatetime = new Date(startDatetime);
    if (endDatetime !== undefined)
      updateData.endDatetime = new Date(endDatetime);

    // Update booking
    const booking = await this.prisma.booking.update({
      where: { id },
      data: updateData,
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

    return booking;
  }

  async cancel(id: string, cancelBookingDto: CancelBookingDto) {
    // Check if booking exists
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException({
        message: 'Booking not found',
        code: 'BOOKING_NOT_FOUND',
      });
    }

    // Check if booking can be cancelled
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new BadRequestException({
        message: `Cannot cancel a booking that is already ${existing.status}`,
        code: 'INVALID_BOOKING_STATUS',
      });
    }

    // If booking is active, set end time to NOW and status to completed
    // If booking is scheduled or attention_required, set status to cancelled
    const now = new Date();
    const updateData: any = {
      cancellationReason: cancelBookingDto.cancellationReason,
    };

    if (existing.status === 'active') {
      updateData.status = 'completed';
      updateData.endDatetime = now;
    } else {
      updateData.status = 'cancelled';
    }

    const booking = await this.prisma.booking.update({
      where: { id },
      data: updateData,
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

    return booking;
  }

  async remove(id: string) {
    // Check if booking exists
    const booking = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      throw new NotFoundException({
        message: 'Booking not found',
        code: 'BOOKING_NOT_FOUND',
      });
    }

    // Only allow deletion of completed or cancelled bookings
    if (booking.status === 'scheduled' || booking.status === 'active') {
      throw new BadRequestException({
        message: 'Cannot delete a booking that is scheduled or active. Please cancel it first.',
        code: 'BOOKING_IN_USE',
      });
    }

    await this.prisma.booking.delete({
      where: { id },
    });

    return { message: 'Booking deleted successfully' };
  }
}

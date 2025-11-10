import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { UpdateMaintenanceDto } from './dto/update-maintenance.dto';
import { QueryMaintenanceDto } from './dto/query-maintenance.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class MaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createMaintenanceDto: CreateMaintenanceDto) {
    const {
      vehicleId,
      priority,
      startDatetime,
      endDatetime,
      status,
      ...rest
    } = createMaintenanceDto;

    // Validate that vehicle exists
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException({
        message: 'Vehicle not found',
        code: 'VEHICLE_NOT_FOUND',
      });
    }

    // Validate dates for regular maintenance
    if (priority === 'regular') {
      if (!startDatetime || !endDatetime) {
        throw new BadRequestException({
          message:
            'Start datetime and end datetime are required for regular maintenance',
          code: 'MISSING_DATES',
        });
      }

      const start = new Date(startDatetime);
      const end = new Date(endDatetime);

      if (start >= end) {
        throw new BadRequestException({
          message: 'End datetime must be after start datetime',
          code: 'INVALID_DATE_RANGE',
        });
      }

      // Check for conflicts with bookings
      const conflictingBookings = await this.prisma.booking.findMany({
        where: {
          vehicleId,
          status: { in: ['scheduled', 'active'] },
          OR: [
            // Booking starts during maintenance
            {
              startDatetime: {
                gte: start,
                lt: end,
              },
            },
            // Booking ends during maintenance
            {
              endDatetime: {
                gt: start,
                lte: end,
              },
            },
            // Booking spans entire maintenance
            {
              AND: [
                { startDatetime: { lte: start } },
                { endDatetime: { gte: end } },
              ],
            },
          ],
        },
      });

      // Mark conflicting bookings as attention_required
      if (conflictingBookings.length > 0) {
        await this.prisma.booking.updateMany({
          where: {
            id: { in: conflictingBookings.map((b) => b.id) },
          },
          data: {
            status: 'attention_required',
          },
        });

        console.log(
          `Marked ${conflictingBookings.length} overlapping booking(s) as attention required for maintenance on vehicle ${vehicleId}`,
        );
      }
    } else if (priority === 'emergency') {
      // Emergency maintenance doesn't require dates and starts immediately
      if (startDatetime || endDatetime) {
        throw new BadRequestException({
          message: 'Emergency maintenance should not have start/end datetimes',
          code: 'EMERGENCY_NO_DATES',
        });
      }
    }

    // Determine status based on priority
    let finalStatus = status;
    if (!finalStatus) {
      finalStatus = priority === 'emergency' ? 'in_progress' : 'scheduled';
    }

    // Create maintenance record
    const maintenance = await this.prisma.maintenance.create({
      data: {
        vehicleId,
        priority,
        status: finalStatus,
        startDatetime: startDatetime ? new Date(startDatetime) : null,
        endDatetime: endDatetime ? new Date(endDatetime) : null,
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
      },
    });

    return maintenance;
  }

  async findAll(query: QueryMaintenanceDto) {
    const {
      search,
      vehicleId,
      priority,
      status,
      startDateFrom,
      startDateTo,
      endDateFrom,
      endDateTo,
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    // Build where clause
    const where: Prisma.MaintenanceWhereInput = {};

    // Search filter (searches across maintenance type and description)
    if (search) {
      where.OR = [
        { maintenanceType: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        {
          vehicle: {
            OR: [
              { licensePlate: { contains: search, mode: 'insensitive' } },
              { make: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    if (vehicleId) {
      where.vehicleId = vehicleId;
    }

    if (priority) {
      where.priority = priority;
    }

    if (status) {
      where.status = status;
    }

    // Date range filters
    if (startDateFrom || startDateTo) {
      where.startDatetime = {};
      if (startDateFrom) where.startDatetime.gte = new Date(startDateFrom);
      if (startDateTo) where.startDatetime.lte = new Date(startDateTo);
    }

    if (endDateFrom || endDateTo) {
      where.endDatetime = {};
      if (endDateFrom) where.endDatetime.gte = new Date(endDateFrom);
      if (endDateTo) where.endDatetime.lte = new Date(endDateTo);
    }

    // Build orderBy clause
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    // Get total count
    const total = await this.prisma.maintenance.count({ where });

    // Get paginated results
    const maintenances = await this.prisma.maintenance.findMany({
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
      },
    });

    const totalPages = Math.ceil(total / Math.min(limit, 100));

    return {
      data: maintenances,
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
    const maintenance = await this.prisma.maintenance.findUnique({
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
      },
    });

    if (!maintenance) {
      throw new NotFoundException({
        message: 'Maintenance record not found',
        code: 'MAINTENANCE_NOT_FOUND',
      });
    }

    return maintenance;
  }

  async update(id: string, updateMaintenanceDto: UpdateMaintenanceDto) {
    // Check if maintenance exists
    const existing = await this.prisma.maintenance.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException({
        message: 'Maintenance record not found',
        code: 'MAINTENANCE_NOT_FOUND',
      });
    }

    const {
      vehicleId,
      priority,
      startDatetime,
      endDatetime,
      status,
      ...rest
    } = updateMaintenanceDto;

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
    }

    // Determine priority (existing or new)
    const finalPriority = priority || existing.priority;

    // Validate dates for regular maintenance
    if (finalPriority === 'regular') {
      const finalStartDatetime = startDatetime
        ? new Date(startDatetime)
        : existing.startDatetime;
      const finalEndDatetime = endDatetime
        ? new Date(endDatetime)
        : existing.endDatetime;

      if (!finalStartDatetime || !finalEndDatetime) {
        throw new BadRequestException({
          message:
            'Start datetime and end datetime are required for regular maintenance',
          code: 'MISSING_DATES',
        });
      }

      if (finalStartDatetime >= finalEndDatetime) {
        throw new BadRequestException({
          message: 'End datetime must be after start datetime',
          code: 'INVALID_DATE_RANGE',
        });
      }

      // Check for conflicts with bookings (excluding current maintenance window)
      const finalVehicleId = vehicleId || existing.vehicleId;
      const conflictingBookings = await this.prisma.booking.findMany({
        where: {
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

      // Mark conflicting bookings as attention_required
      if (conflictingBookings.length > 0) {
        await this.prisma.booking.updateMany({
          where: {
            id: { in: conflictingBookings.map((b) => b.id) },
          },
          data: {
            status: 'attention_required',
          },
        });

        console.log(
          `Marked ${conflictingBookings.length} overlapping booking(s) as attention required for updated maintenance on vehicle ${finalVehicleId}`,
        );
      }
    }

    // Build update data
    const updateData: any = { ...rest };

    if (vehicleId) updateData.vehicleId = vehicleId;
    if (priority) updateData.priority = priority;
    if (status) updateData.status = status;
    if (startDatetime !== undefined)
      updateData.startDatetime = startDatetime
        ? new Date(startDatetime)
        : null;
    if (endDatetime !== undefined)
      updateData.endDatetime = endDatetime ? new Date(endDatetime) : null;

    // Update maintenance record
    const maintenance = await this.prisma.maintenance.update({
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
      },
    });

    return maintenance;
  }

  async remove(id: string) {
    // Check if maintenance exists and is not in progress
    const maintenance = await this.prisma.maintenance.findUnique({
      where: { id },
    });

    if (!maintenance) {
      throw new NotFoundException({
        message: 'Maintenance record not found',
        code: 'MAINTENANCE_NOT_FOUND',
      });
    }

    if (maintenance.status === 'in_progress') {
      throw new BadRequestException({
        message: 'Cannot delete maintenance that is in progress',
        code: 'MAINTENANCE_IN_PROGRESS',
      });
    }

    await this.prisma.maintenance.delete({
      where: { id },
    });

    return { message: 'Maintenance record deleted successfully' };
  }

  async complete(id: string) {
    // Check if maintenance exists
    const maintenance = await this.prisma.maintenance.findUnique({
      where: { id },
    });

    if (!maintenance) {
      throw new NotFoundException({
        message: 'Maintenance record not found',
        code: 'MAINTENANCE_NOT_FOUND',
      });
    }

    // Check if already completed or cancelled
    if (maintenance.status === 'completed') {
      throw new BadRequestException({
        message: 'Maintenance is already completed',
        code: 'ALREADY_COMPLETED',
      });
    }

    if (maintenance.status === 'cancelled') {
      throw new BadRequestException({
        message: 'Cannot complete a cancelled maintenance',
        code: 'MAINTENANCE_CANCELLED',
      });
    }

    // Update status to completed
    const updated = await this.prisma.maintenance.update({
      where: { id },
      data: { status: 'completed' },
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
            year: true,
          },
        },
      },
    });

    return updated;
  }

  async cancel(id: string) {
    // Check if maintenance exists
    const maintenance = await this.prisma.maintenance.findUnique({
      where: { id },
    });

    if (!maintenance) {
      throw new NotFoundException({
        message: 'Maintenance record not found',
        code: 'MAINTENANCE_NOT_FOUND',
      });
    }

    // Check if already completed or cancelled
    if (maintenance.status === 'completed') {
      throw new BadRequestException({
        message: 'Cannot cancel a completed maintenance',
        code: 'ALREADY_COMPLETED',
      });
    }

    if (maintenance.status === 'cancelled') {
      throw new BadRequestException({
        message: 'Maintenance is already cancelled',
        code: 'ALREADY_CANCELLED',
      });
    }

    // Update status to cancelled
    const updated = await this.prisma.maintenance.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        vehicle: {
          select: {
            licensePlate: true,
            make: true,
            model: true,
            year: true,
          },
        },
      },
    });

    return updated;
  }
}

import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { QueryVehicleDto } from './dto/query-vehicle.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createVehicleDto: CreateVehicleDto) {
    try {
      const vehicle = await this.prisma.vehicle.create({
        data: createVehicleDto,
      });
      return vehicle;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const target = (error.meta?.target as string[]) || [];
          if (target.includes('license_plate')) {
            throw new ConflictException({
              message: 'License plate already exists',
              code: 'DUPLICATE_LICENSE_PLATE',
              fields: { licensePlate: 'License plate already exists' },
            });
          }
          if (target.includes('vin')) {
            throw new ConflictException({
              message: 'VIN already exists',
              code: 'DUPLICATE_VIN',
              fields: { vin: 'VIN already exists' },
            });
          }
        }
      }
      throw error;
    }
  }

  async findAll(query: QueryVehicleDto) {
    const { search, status, make, model, color, yearMin, yearMax, page = 1, limit = 50 } = query;

    // Build where clause
    const where: Prisma.VehicleWhereInput = {};

    // Search filter (searches across multiple fields)
    if (search) {
      where.OR = [
        { licensePlate: { contains: search, mode: 'insensitive' } },
        { vin: { contains: search, mode: 'insensitive' } },
        { make: { contains: search, mode: 'insensitive' } },
        { model: { contains: search, mode: 'insensitive' } },
        { color: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Make filter
    if (make) {
      where.make = { contains: make, mode: 'insensitive' };
    }

    // Model filter
    if (model) {
      where.model = { contains: model, mode: 'insensitive' };
    }

    // Color filter
    if (color) {
      where.color = { contains: color, mode: 'insensitive' };
    }

    // Year range filter
    if (yearMin || yearMax) {
      where.year = {};
      if (yearMin) where.year.gte = yearMin;
      if (yearMax) where.year.lte = yearMax;
    }

    // Get total count
    const total = await this.prisma.vehicle.count({ where });

    // Get paginated results
    const vehicles = await this.prisma.vehicle.findMany({
      where,
      orderBy: { licensePlate: 'asc' },
      skip: (page - 1) * Math.min(limit, 100),
      take: Math.min(limit, 100),
    });

    const totalPages = Math.ceil(total / Math.min(limit, 100));

    return {
      data: vehicles,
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
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        bookings: {
          where: {
            status: { in: ['scheduled', 'active'] },
          },
          orderBy: { startDatetime: 'asc' },
          take: 10,
        },
        maintenances: {
          where: {
            status: { in: ['scheduled', 'in_progress'] },
          },
          orderBy: { startDatetime: 'asc' },
          take: 10,
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException({
        message: 'Vehicle not found',
        code: 'VEHICLE_NOT_FOUND',
      });
    }

    return vehicle;
  }

  async update(id: string, updateVehicleDto: UpdateVehicleDto) {
    try {
      // Check if vehicle is being made inactive
      const isBeingDeactivated = updateVehicleDto.status === 'inactive';

      // Use a transaction to ensure data consistency
      const result = await this.prisma.$transaction(async (tx) => {
        // Update the vehicle
        const vehicle = await tx.vehicle.update({
          where: { id },
          data: updateVehicleDto,
        });

        // If vehicle is being deactivated, mark all scheduled bookings as attention_required
        if (isBeingDeactivated) {
          const updatedBookings = await tx.booking.updateMany({
            where: {
              vehicleId: id,
              status: 'scheduled',
            },
            data: {
              status: 'attention_required',
            },
          });

          // Log the number of updated bookings
          if (updatedBookings.count > 0) {
            console.log(
              `Marked ${updatedBookings.count} scheduled booking(s) as attention required for vehicle ${id}`,
            );
          }
        }

        return vehicle;
      });

      return result;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException({
            message: 'Vehicle not found',
            code: 'VEHICLE_NOT_FOUND',
          });
        }
        if (error.code === 'P2002') {
          const target = (error.meta?.target as string[]) || [];
          if (target.includes('license_plate')) {
            throw new ConflictException({
              message: 'License plate already exists',
              code: 'DUPLICATE_LICENSE_PLATE',
              fields: { licensePlate: 'License plate already exists' },
            });
          }
          if (target.includes('vin')) {
            throw new ConflictException({
              message: 'VIN already exists',
              code: 'DUPLICATE_VIN',
              fields: { vin: 'VIN already exists' },
            });
          }
        }
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      // Check for active or scheduled bookings
      const bookingsCount = await this.prisma.booking.count({
        where: {
          vehicleId: id,
          status: { in: ['scheduled', 'active'] },
        },
      });

      if (bookingsCount > 0) {
        throw new BadRequestException({
          message: `Cannot delete vehicle with ${bookingsCount} active or scheduled booking(s)`,
          code: 'VEHICLE_HAS_BOOKINGS',
        });
      }

      // Check for active maintenance
      const maintenanceCount = await this.prisma.maintenance.count({
        where: {
          vehicleId: id,
          status: { in: ['scheduled', 'in_progress'] },
        },
      });

      if (maintenanceCount > 0) {
        throw new BadRequestException({
          message: `Cannot delete vehicle with ${maintenanceCount} scheduled or in-progress maintenance record(s)`,
          code: 'VEHICLE_HAS_MAINTENANCE',
        });
      }

      await this.prisma.vehicle.delete({
        where: { id },
      });

      return { message: 'Vehicle deleted successfully' };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException({
            message: 'Vehicle not found',
            code: 'VEHICLE_NOT_FOUND',
          });
        }
      }
      throw error;
    }
  }
}

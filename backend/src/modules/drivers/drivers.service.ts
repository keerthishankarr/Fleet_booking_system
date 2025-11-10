import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { QueryDriverDto } from './dto/query-driver.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDriverDto: CreateDriverDto) {
    try {
      const driver = await this.prisma.driver.create({
        data: createDriverDto,
      });
      return driver;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const target = (error.meta?.target as string[]) || [];
          if (target.includes('email')) {
            throw new ConflictException({
              message: 'Email already exists',
              code: 'DUPLICATE_EMAIL',
              fields: { email: 'Email already exists' },
            });
          }
        }
      }
      throw error;
    }
  }

  async findAll(query: QueryDriverDto) {
    const {
      search,
      status,
      page = 1,
      limit = 50,
      sortBy = 'lastName',
      sortOrder = 'asc',
    } = query;

    // Build where clause
    const where: Prisma.DriverWhereInput = {};

    // Search filter
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Build orderBy clause
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    // Get total count
    const total = await this.prisma.driver.count({ where });

    // Get paginated results
    const drivers = await this.prisma.driver.findMany({
      where,
      orderBy,
      skip: (page - 1) * Math.min(limit, 100),
      take: Math.min(limit, 100),
    });

    const totalPages = Math.ceil(total / Math.min(limit, 100));

    return {
      data: drivers,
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
    const driver = await this.prisma.driver.findUnique({
      where: { id },
      include: {
        bookings: {
          where: {
            status: { in: ['scheduled', 'active'] },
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
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException({
        message: 'Driver not found',
        code: 'DRIVER_NOT_FOUND',
      });
    }

    return driver;
  }

  async update(id: string, updateDriverDto: UpdateDriverDto) {
    try {
      // Check if driver is being made inactive
      const isBeingDeactivated = updateDriverDto.status === 'inactive';

      // Use a transaction to ensure data consistency
      const result = await this.prisma.$transaction(async (tx) => {
        // Update the driver
        const driver = await tx.driver.update({
          where: { id },
          data: updateDriverDto,
        });

        // If driver is being deactivated, cancel all scheduled bookings
        if (isBeingDeactivated) {
          const cancelledBookings = await tx.booking.updateMany({
            where: {
              driverId: id,
              status: 'scheduled',
            },
            data: {
              status: 'cancelled',
              cancellationReason: 'Driver was made inactive',
            },
          });

          // Log the number of cancelled bookings
          if (cancelledBookings.count > 0) {
            console.log(
              `Cancelled ${cancelledBookings.count} scheduled booking(s) for driver ${id}`,
            );
          }
        }

        return driver;
      });

      return result;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException({
            message: 'Driver not found',
            code: 'DRIVER_NOT_FOUND',
          });
        }
        if (error.code === 'P2002') {
          const target = (error.meta?.target as string[]) || [];
          if (target.includes('email')) {
            throw new ConflictException({
              message: 'Email already exists',
              code: 'DUPLICATE_EMAIL',
              fields: { email: 'Email already exists' },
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
          driverId: id,
          status: { in: ['scheduled', 'active'] },
        },
      });

      if (bookingsCount > 0) {
        throw new BadRequestException({
          message: `Cannot delete driver with ${bookingsCount} active or scheduled booking(s)`,
          code: 'DRIVER_HAS_BOOKINGS',
        });
      }

      await this.prisma.driver.delete({
        where: { id },
      });

      return { message: 'Driver deleted successfully' };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException({
            message: 'Driver not found',
            code: 'DRIVER_NOT_FOUND',
          });
        }
      }
      throw error;
    }
  }
}

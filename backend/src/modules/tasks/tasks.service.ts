import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Auto-transition scheduled bookings to active
   * Runs every minute
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async activateScheduledBookings() {
    this.logger.debug('Checking for bookings to activate...');

    const now = new Date();

    // Find all scheduled bookings whose start time has passed
    const bookingsToActivate = await this.prisma.booking.findMany({
      where: {
        status: 'scheduled',
        startDatetime: {
          lte: now,
        },
      },
    });

    if (bookingsToActivate.length === 0) {
      this.logger.debug('No bookings to activate');
      return;
    }

    // Update all bookings to active status
    const result = await this.prisma.booking.updateMany({
      where: {
        id: {
          in: bookingsToActivate.map((b) => b.id),
        },
      },
      data: {
        status: 'active',
      },
    });

    this.logger.log(
      `Activated ${result.count} booking(s): ${bookingsToActivate.map((b) => b.id).join(', ')}`,
    );
  }

  /**
   * Auto-transition active bookings to completed
   * Runs every minute
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async completeActiveBookings() {
    this.logger.debug('Checking for bookings to complete...');

    const now = new Date();

    // Find all active bookings whose end time has passed
    const bookingsToComplete = await this.prisma.booking.findMany({
      where: {
        status: 'active',
        endDatetime: {
          lte: now,
        },
      },
    });

    if (bookingsToComplete.length === 0) {
      this.logger.debug('No bookings to complete');
      return;
    }

    // Update all bookings to completed status
    const result = await this.prisma.booking.updateMany({
      where: {
        id: {
          in: bookingsToComplete.map((b) => b.id),
        },
      },
      data: {
        status: 'completed',
      },
    });

    this.logger.log(
      `Completed ${result.count} booking(s): ${bookingsToComplete.map((b) => b.id).join(', ')}`,
    );
  }

  /**
   * Flag bookings with emergency maintenance conflicts
   * Runs every 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async flagBookingsWithEmergencyMaintenance() {
    this.logger.debug('Checking for emergency maintenance conflicts...');

    const now = new Date();

    // Find all emergency maintenance records that are scheduled or in_progress
    const emergencyMaintenances = await this.prisma.maintenance.findMany({
      where: {
        priority: 'emergency',
        status: {
          in: ['scheduled', 'in_progress'],
        },
      },
      select: {
        id: true,
        vehicleId: true,
        startDatetime: true,
        endDatetime: true,
      },
    });

    if (emergencyMaintenances.length === 0) {
      this.logger.debug('No emergency maintenance to check');
      return;
    }

    let totalFlagged = 0;

    // For each emergency maintenance, check for conflicting bookings
    for (const maintenance of emergencyMaintenances) {
      // If maintenance has no datetime, flag all scheduled/active bookings for that vehicle
      if (!maintenance.startDatetime || !maintenance.endDatetime) {
        const result = await this.prisma.booking.updateMany({
          where: {
            vehicleId: maintenance.vehicleId,
            status: {
              in: ['scheduled', 'active'],
            },
          },
          data: {
            status: 'attention_required',
          },
        });

        if (result.count > 0) {
          this.logger.warn(
            `Flagged ${result.count} booking(s) for vehicle ${maintenance.vehicleId} due to emergency maintenance ${maintenance.id}`,
          );
          totalFlagged += result.count;
        }
      } else {
        // If maintenance has datetime, flag only conflicting bookings
        const conflictingBookings = await this.prisma.booking.findMany({
          where: {
            vehicleId: maintenance.vehicleId,
            status: {
              in: ['scheduled', 'active'],
            },
            OR: [
              {
                startDatetime: {
                  gte: maintenance.startDatetime,
                  lt: maintenance.endDatetime,
                },
              },
              {
                endDatetime: {
                  gt: maintenance.startDatetime,
                  lte: maintenance.endDatetime,
                },
              },
              {
                AND: [
                  { startDatetime: { lte: maintenance.startDatetime } },
                  { endDatetime: { gte: maintenance.endDatetime } },
                ],
              },
            ],
          },
        });

        if (conflictingBookings.length > 0) {
          const result = await this.prisma.booking.updateMany({
            where: {
              id: {
                in: conflictingBookings.map((b) => b.id),
              },
            },
            data: {
              status: 'attention_required',
            },
          });

          this.logger.warn(
            `Flagged ${result.count} booking(s) for vehicle ${maintenance.vehicleId} due to emergency maintenance ${maintenance.id}: ${conflictingBookings.map((b) => b.id).join(', ')}`,
          );
          totalFlagged += result.count;
        }
      }
    }

    if (totalFlagged === 0) {
      this.logger.debug('No bookings flagged for emergency maintenance');
    } else {
      this.logger.log(`Total bookings flagged: ${totalFlagged}`);
    }
  }

  /**
   * Manual trigger for testing - activate scheduled bookings
   */
  async triggerActivateBookings() {
    this.logger.log('Manually triggered: Activate scheduled bookings');
    return await this.activateScheduledBookings();
  }

  /**
   * Manual trigger for testing - complete active bookings
   */
  async triggerCompleteBookings() {
    this.logger.log('Manually triggered: Complete active bookings');
    return await this.completeActiveBookings();
  }

  /**
   * Manual trigger for testing - flag emergency maintenance conflicts
   */
  async triggerFlagEmergencyConflicts() {
    this.logger.log('Manually triggered: Flag emergency maintenance conflicts');
    return await this.flagBookingsWithEmergencyMaintenance();
  }
}

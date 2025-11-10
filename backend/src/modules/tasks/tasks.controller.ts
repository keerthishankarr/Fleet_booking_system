import { Controller, Post } from '@nestjs/common';
import { TasksService } from './tasks.service';

@Controller('api/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('activate-bookings')
  async triggerActivateBookings() {
    await this.tasksService.triggerActivateBookings();
    return { message: 'Manual activation trigger executed' };
  }

  @Post('complete-bookings')
  async triggerCompleteBookings() {
    await this.tasksService.triggerCompleteBookings();
    return { message: 'Manual completion trigger executed' };
  }

  @Post('flag-emergency-conflicts')
  async triggerFlagEmergencyConflicts() {
    await this.tasksService.triggerFlagEmergencyConflicts();
    return { message: 'Manual emergency conflict check executed' };
  }
}

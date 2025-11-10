import {
  IsString,
  IsUUID,
  IsEnum,
  IsOptional,
  MaxLength,
  IsDateString,
  ValidateIf,
} from 'class-validator';
import { MaintenancePriority, MaintenanceStatus } from '@prisma/client';

export class CreateMaintenanceDto {
  @IsUUID('4', { message: 'Invalid vehicle ID format' })
  vehicleId: string;

  @IsString()
  @MaxLength(50, {
    message: 'Maintenance type must be maximum 50 characters',
  })
  maintenanceType: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, {
    message: 'Description must be maximum 500 characters',
  })
  description?: string;

  @IsEnum(MaintenancePriority, {
    message: 'Priority must be regular or emergency',
  })
  priority: MaintenancePriority;

  @IsOptional()
  @IsEnum(MaintenanceStatus, {
    message: 'Status must be scheduled, in_progress, completed, or cancelled',
  })
  status?: MaintenanceStatus;

  // Start datetime is required for regular maintenance
  @ValidateIf((o) => o.priority === 'regular')
  @IsDateString(
    {},
    { message: 'Start datetime must be a valid ISO 8601 date string' },
  )
  startDatetime?: string;

  // End datetime is required for regular maintenance
  @ValidateIf((o) => o.priority === 'regular')
  @IsDateString(
    {},
    { message: 'End datetime must be a valid ISO 8601 date string' },
  )
  endDatetime?: string;
}

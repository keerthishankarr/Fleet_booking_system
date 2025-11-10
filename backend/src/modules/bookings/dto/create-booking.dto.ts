import {
  IsString,
  IsUUID,
  IsDateString,
  IsOptional,
  IsEnum,
  MaxLength,
} from 'class-validator';
import { BookingStatus } from '@prisma/client';

export class CreateBookingDto {
  @IsUUID('4', { message: 'Invalid vehicle ID format' })
  vehicleId: string;

  @IsUUID('4', { message: 'Invalid driver ID format' })
  driverId: string;

  @IsDateString({}, { message: 'Start datetime must be a valid ISO 8601 date string' })
  startDatetime: string;

  @IsDateString({}, { message: 'End datetime must be a valid ISO 8601 date string' })
  endDatetime: string;

  @IsOptional()
  @IsEnum(BookingStatus, {
    message: 'Status must be scheduled, active, completed, attention_required, or cancelled',
  })
  status?: BookingStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Cancellation reason must be maximum 500 characters' })
  cancellationReason?: string;
}

import {
  IsOptional,
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BookingStatus } from '@prisma/client';

export class QueryBookingDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Invalid vehicle ID format' })
  vehicleId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Invalid driver ID format' })
  driverId?: string;

  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 50;

  @IsOptional()
  @IsEnum(['startDatetime', 'endDatetime', 'status', 'createdAt'], {
    message: 'Sort by must be one of: startDatetime, endDatetime, status, createdAt',
  })
  sortBy?: string = 'startDatetime';

  @IsOptional()
  @IsEnum(['asc', 'desc'], {
    message: 'Sort order must be asc or desc',
  })
  sortOrder?: string = 'desc';
}

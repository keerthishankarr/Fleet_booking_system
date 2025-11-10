import {
  IsString,
  IsInt,
  IsEnum,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  Min,
  Max,
  IsDate,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { VehicleStatus } from '@prisma/client';

export class CreateVehicleDto {
  @IsString()
  @MinLength(1, { message: 'License plate is required' })
  @MaxLength(20, { message: 'License plate must be maximum 20 characters' })
  @Matches(/^[A-Z0-9-]+$/i, {
    message: 'License plate can only contain letters, numbers, and hyphens',
  })
  licensePlate: string;

  @IsString()
  @MinLength(17, { message: 'VIN must be exactly 17 characters' })
  @MaxLength(17, { message: 'VIN must be exactly 17 characters' })
  @Matches(/^[A-HJ-NPR-Z0-9]{17}$/, {
    message: 'VIN must be exactly 17 alphanumeric characters (no I, O, Q)',
  })
  vin: string;

  @IsString()
  @MinLength(1, { message: 'Make is required' })
  @MaxLength(50, { message: 'Make must be maximum 50 characters' })
  @Matches(/^[a-zA-Z\s]+$/, { message: 'Make can only contain letters and spaces' })
  make: string;

  @IsString()
  @MinLength(1, { message: 'Model is required' })
  @MaxLength(50, { message: 'Model must be maximum 50 characters' })
  model: string;

  @IsInt({ message: 'Year must be an integer' })
  @Min(1900, { message: 'Year must be at least 1900' })
  @Max(new Date().getFullYear() + 1, {
    message: `Year must be at most ${new Date().getFullYear() + 1}`,
  })
  year: number;

  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'Color must be maximum 30 characters' })
  @Matches(/^[a-zA-Z\s]*$/, { message: 'Color can only contain letters and spaces' })
  color?: string;

  @Type(() => Date)
  @IsDate({ message: 'Onboarding date must be a valid date' })
  onboardingDate: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Offboarding date must be a valid date' })
  offboardingDate?: Date;

  @IsOptional()
  @IsEnum(VehicleStatus, { message: 'Status must be active or inactive' })
  status?: VehicleStatus;
}

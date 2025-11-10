import {
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { DriverStatus } from '@prisma/client';

export class CreateDriverDto {
  @IsString()
  @MinLength(1, { message: 'First name is required' })
  @MaxLength(50, { message: 'First name must be maximum 50 characters' })
  @Matches(/^[a-zA-Z\s]+$/, { message: 'First name can only contain letters and spaces' })
  firstName: string;

  @IsString()
  @MinLength(1, { message: 'Last name is required' })
  @MaxLength(50, { message: 'Last name must be maximum 50 characters' })
  @Matches(/^[a-zA-Z\s]+$/, { message: 'Last name can only contain letters and spaces' })
  lastName: string;

  @IsEmail({}, { message: 'Invalid email format' })
  @MaxLength(100, { message: 'Email must be maximum 100 characters' })
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(20, { message: 'Phone must be maximum 20 characters' })
  @Matches(/^[+\d\s\-()]*$/, { message: 'Invalid phone number format' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Address line 1 must be maximum 255 characters' })
  addressLine1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'City must be maximum 100 characters' })
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'State must be maximum 100 characters' })
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Country must be maximum 100 characters' })
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20, { message: 'Zip code must be maximum 20 characters' })
  @Matches(/^[A-Za-z0-9\s\-]*$/, { message: 'Invalid zip code format' })
  zipCode?: string;

  @IsOptional()
  @IsEnum(DriverStatus, { message: 'Status must be active or inactive' })
  status?: DriverStatus;
}

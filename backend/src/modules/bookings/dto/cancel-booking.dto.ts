import { IsString, MaxLength } from 'class-validator';

export class CancelBookingDto {
  @IsString()
  @MaxLength(500, {
    message: 'Cancellation reason must be maximum 500 characters',
  })
  cancellationReason: string;
}

import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('kpis')
  getKpis() {
    return this.dashboardService.getKpis();
  }

  @Get('attention-required')
  getAttentionRequired() {
    return this.dashboardService.getAttentionRequired();
  }

  @Get('upcoming-bookings')
  getUpcomingBookings() {
    return this.dashboardService.getUpcomingBookings();
  }

  @Get('vehicle-utilization')
  getVehicleUtilization() {
    return this.dashboardService.getVehicleUtilization();
  }

  @Get('booking-statistics')
  getBookingStatistics(
    @Query('range') range: 'last7' | 'last30' | 'next7' | 'next30' = 'last7',
  ) {
    return this.dashboardService.getBookingStatistics(range);
  }
}

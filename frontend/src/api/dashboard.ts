import apiClient from './client';
import type {
  DashboardKPIs,
  AttentionRequired,
  Booking,
  VehicleUtilization,
  BookingStatistic,
  DateRangeFilter,
} from '../types';

export const dashboardApi = {
  async getKPIs(): Promise<DashboardKPIs> {
    const response = await apiClient.get('/dashboard/kpis');
    return response;
  },

  async getAttentionRequired(): Promise<AttentionRequired> {
    const response = await apiClient.get('/dashboard/attention-required');
    return response;
  },

  async getUpcomingBookings(): Promise<Booking[]> {
    const response = await apiClient.get('/dashboard/upcoming-bookings');
    return response;
  },

  async getVehicleUtilization(): Promise<VehicleUtilization[]> {
    const response = await apiClient.get('/dashboard/vehicle-utilization');
    return response;
  },

  async getBookingStatistics(range: DateRangeFilter): Promise<BookingStatistic[]> {
    const response = await apiClient.get('/dashboard/booking-statistics', {
      params: { range },
    });
    return response;
  },
};

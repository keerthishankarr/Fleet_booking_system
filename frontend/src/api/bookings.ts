import apiClient from './client';
import type {
  Booking,
  CreateBookingDto,
  UpdateBookingDto,
  CancelBookingDto,
  PaginatedResponse,
  BookingStatus,
} from '../types';

export const bookingsApi = {
  async getAll(params?: {
    search?: string;
    vehicleId?: string;
    driverId?: string;
    status?: BookingStatus;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<Booking>> {
    const response = await apiClient.get('/bookings', { params });
    return response;
  },

  async getById(id: string): Promise<Booking> {
    const response = await apiClient.get(`/bookings/${id}`);
    return response;
  },

  async create(data: CreateBookingDto): Promise<Booking> {
    const response = await apiClient.post('/bookings', data);
    return response;
  },

  async update(id: string, data: UpdateBookingDto): Promise<Booking> {
    const response = await apiClient.patch(`/bookings/${id}`, data);
    return response;
  },

  async cancel(id: string, data: CancelBookingDto): Promise<Booking> {
    const response = await apiClient.post(`/bookings/${id}/cancel`, data);
    return response;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/bookings/${id}`);
  },
};

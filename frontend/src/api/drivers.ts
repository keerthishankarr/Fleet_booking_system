import apiClient from './client';
import type {
  Driver,
  CreateDriverDto,
  UpdateDriverDto,
  PaginatedResponse,
  DriverStatus,
} from '../types';

export const driversApi = {
  async getAll(params?: {
    search?: string;
    status?: DriverStatus;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<Driver>> {
    const response = await apiClient.get('/drivers', { params });
    return response;
  },

  async getById(id: string): Promise<Driver> {
    const response = await apiClient.get(`/drivers/${id}`);
    return response;
  },

  async create(data: CreateDriverDto): Promise<Driver> {
    const response = await apiClient.post('/drivers', data);
    return response;
  },

  async update(id: string, data: UpdateDriverDto): Promise<Driver> {
    const response = await apiClient.patch(`/drivers/${id}`, data);
    return response;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/drivers/${id}`);
  },
};

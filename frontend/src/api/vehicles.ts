import apiClient from './client';
import type {
  Vehicle,
  CreateVehicleDto,
  UpdateVehicleDto,
  PaginatedResponse,
  VehicleStatus,
} from '../types';

export const vehiclesApi = {
  async getAll(params?: {
    search?: string;
    make?: string;
    model?: string;
    color?: string;
    status?: VehicleStatus;
    yearMin?: number;
    yearMax?: number;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Vehicle>> {
    const response = await apiClient.get('/vehicles', { params });
    return response;
  },

  async getById(id: string): Promise<Vehicle> {
    const response = await apiClient.get(`/vehicles/${id}`);
    return response;
  },

  async create(data: CreateVehicleDto): Promise<Vehicle> {
    const response = await apiClient.post('/vehicles', data);
    return response;
  },

  async update(id: string, data: UpdateVehicleDto): Promise<Vehicle> {
    const response = await apiClient.patch(`/vehicles/${id}`, data);
    return response;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/vehicles/${id}`);
  },
};

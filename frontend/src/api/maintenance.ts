import apiClient from './client';
import type {
  Maintenance,
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  PaginatedResponse,
  MaintenancePriority,
  MaintenanceStatus,
} from '../types';

export const maintenanceApi = {
  async getAll(params?: {
    search?: string;
    vehicleId?: string;
    priority?: MaintenancePriority;
    status?: MaintenanceStatus;
    startDateFrom?: string;
    startDateTo?: string;
    endDateFrom?: string;
    endDateTo?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<Maintenance>> {
    const response = await apiClient.get('/maintenance', { params });
    return response;
  },

  async getById(id: string): Promise<Maintenance> {
    const response = await apiClient.get(`/maintenance/${id}`);
    return response;
  },

  async create(data: CreateMaintenanceDto): Promise<Maintenance> {
    const response = await apiClient.post('/maintenance', data);
    return response;
  },

  async update(id: string, data: UpdateMaintenanceDto): Promise<Maintenance> {
    const response = await apiClient.patch(`/maintenance/${id}`, data);
    return response;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/maintenance/${id}`);
  },

  async complete(id: string): Promise<Maintenance> {
    const response = await apiClient.patch(`/maintenance/${id}/complete`);
    return response;
  },

  async cancel(id: string): Promise<Maintenance> {
    const response = await apiClient.patch(`/maintenance/${id}/cancel`);
    return response;
  },
};

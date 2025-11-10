export type VehicleStatus = 'active' | 'inactive' | 'maintenance';
export type DriverStatus = 'active' | 'inactive';
export type MaintenancePriority = 'emergency' | 'regular';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type BookingStatus = 'scheduled' | 'active' | 'completed' | 'cancelled' | 'attention_required';

export interface Vehicle {
  id: string;
  licensePlate: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  color?: string | null;
  onboardingDate: string;
  offboardingDate?: string | null;
  status: VehicleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zipCode: string | null;
  status: DriverStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Maintenance {
  id: string;
  vehicleId: string;
  maintenanceType: string;
  description: string | null;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  startDatetime: string | null;
  endDatetime: string | null;
  cost: number | null;
  createdAt: string;
  updatedAt: string;
  vehicle?: {
    licensePlate: string;
    make: string;
    model: string;
    year: number;
  };
}

export interface Booking {
  id: string;
  vehicleId: string;
  driverId: string;
  startDatetime: string;
  endDatetime: string;
  status: BookingStatus;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  vehicle?: {
    licensePlate: string;
    make: string;
    model: string;
    year: number;
  };
  driver?: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  };
}

export interface DashboardKPIs {
  totalVehicles: number;
  activeDrivers: number;
  bookingsToday: number;
  vehiclesInMaintenance: number;
}

export interface AttentionRequired {
  bookingsNeedingAttention: Array<{
    id: string;
    type: string;
    status: string;
    startDatetime: string;
    endDatetime: string;
    vehicle: string;
    driver: string;
  }>;
  emergencyMaintenance: Array<{
    id: string;
    type: string;
    priority: string;
    status: string;
    maintenanceType: string;
    vehicle: string;
    description: string;
    startDatetime: string | null;
    endDatetime: string | null;
  }>;
  overdueBookings: Array<{
    id: string;
    type: string;
    status: string;
    startDatetime: string;
    endDatetime: string;
    vehicle: string;
    driver: string;
    minutesOverdue: number;
  }>;
}

export interface VehicleUtilization {
  vehicleId: string;
  licensePlate: string;
  vehicle: string;
  status: string;
  totalBookings: number;
  totalHoursBooked: number;
  utilizationPercentage: number;
}

export interface BookingStatistic {
  date: string;
  count: number;
}

export type DateRangeFilter = 'last7' | 'last30' | 'next7' | 'next30';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  conflicts?: any[];
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface CreateVehicleDto {
  licensePlate: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  color?: string;
  onboardingDate: string;
  offboardingDate?: string;
  status?: VehicleStatus;
}

export interface UpdateVehicleDto {
  licensePlate?: string;
  vin?: string;
  make?: string;
  model?: string;
  year?: number;
  color?: string;
  onboardingDate?: string;
  offboardingDate?: string;
  status?: VehicleStatus;
}

export interface CreateDriverDto {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  status?: DriverStatus;
}

export interface UpdateDriverDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  status?: DriverStatus;
}

export interface CreateMaintenanceDto {
  vehicleId: string;
  maintenanceType: string;
  description?: string;
  priority: MaintenancePriority;
  status?: MaintenanceStatus;
  startDatetime?: string;
  endDatetime?: string;
}

export interface UpdateMaintenanceDto {
  maintenanceType?: string;
  description?: string;
  priority?: MaintenancePriority;
  status?: MaintenanceStatus;
  startDatetime?: string;
  endDatetime?: string;
  cost?: number;
}

export interface CreateBookingDto {
  vehicleId: string;
  driverId: string;
  startDatetime: string;
  endDatetime: string;
  status?: BookingStatus;
}

export interface UpdateBookingDto {
  vehicleId?: string;
  driverId?: string;
  startDatetime?: string;
  endDatetime?: string;
  status?: BookingStatus;
}

export interface CancelBookingDto {
  cancellationReason: string;
}

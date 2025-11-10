import { useEffect, useState } from 'react';
import { dashboardApi } from '../api';
import type { DashboardKPIs, AttentionRequired, VehicleUtilization, BookingStatistic, DateRangeFilter } from '../types';
import { formatDateTime, formatStatus, getStatusColor } from '../utils/format';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [attention, setAttention] = useState<AttentionRequired | null>(null);
  const [utilization, setUtilization] = useState<VehicleUtilization[]>([]);
  const [bookingStats, setBookingStats] = useState<BookingStatistic[]>([]);
  const [dateRange, setDateRange] = useState<DateRangeFilter>('last7');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [kpisData, attentionData, utilizationData] = await Promise.all([
        dashboardApi.getKPIs(),
        dashboardApi.getAttentionRequired(),
        dashboardApi.getVehicleUtilization(),
      ]);
      setKpis(kpisData);
      setAttention(attentionData);
      setUtilization(utilizationData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBookingStats = async () => {
    try {
      const stats = await dashboardApi.getBookingStatistics(dateRange);
      setBookingStats(stats);
    } catch (error) {
      console.error('Failed to load booking statistics:', error);
    }
  };

  useEffect(() => {
    loadData();
    loadBookingStats();
  }, []);

  useEffect(() => {
    loadBookingStats();
  }, [dateRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  const totalAttentionItems =
    (attention?.bookingsNeedingAttention.length || 0) +
    (attention?.emergencyMaintenance.length || 0) +
    (attention?.overdueBookings.length || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-500">Total Vehicles</div>
          <div className="mt-2 text-3xl font-semibold text-gray-900">{kpis?.totalVehicles || 0}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-500">Active Drivers</div>
          <div className="mt-2 text-3xl font-semibold text-gray-900">{kpis?.activeDrivers || 0}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-500">Bookings Today</div>
          <div className="mt-2 text-3xl font-semibold text-gray-900">{kpis?.bookingsToday || 0}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-500">In Maintenance</div>
          <div className="mt-2 text-3xl font-semibold text-gray-900">{kpis?.vehiclesInMaintenance || 0}</div>
        </div>
      </div>

      {/* Attention Required and Vehicle Bookings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attention Required */}
        {totalAttentionItems > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Attention Required</h2>
              <p className="text-sm text-gray-500 mt-1">{totalAttentionItems} items need your attention</p>
            </div>
            <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
            {/* Emergency Maintenance */}
            {attention?.emergencyMaintenance.map((item) => (
              <div key={item.id} className="flex items-start space-x-3 p-4 bg-red-50 rounded-lg">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-red-100">
                    <span className="text-sm font-medium text-red-800">!</span>
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Emergency Maintenance</p>
                  <p className="text-sm text-gray-500 mt-1">{item.vehicle} - {item.maintenanceType}</p>
                  <p className="text-xs text-gray-400 mt-1">{item.description}</p>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                  {formatStatus(item.status)}
                </span>
              </div>
            ))}

            {/* Overdue Bookings */}
            {attention?.overdueBookings.map((item) => (
              <div key={item.id} className="flex items-start space-x-3 p-4 bg-orange-50 rounded-lg">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-orange-100">
                    <span className="text-sm font-medium text-orange-800">⏰</span>
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Overdue Booking</p>
                  <p className="text-sm text-gray-500 mt-1">{item.vehicle} - {item.driver}</p>
                  <p className="text-xs text-gray-400 mt-1">Overdue by {item.minutesOverdue} minutes</p>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                  {formatStatus(item.status)}
                </span>
              </div>
            ))}

            {/* Bookings Needing Attention */}
            {attention?.bookingsNeedingAttention.map((item) => (
              <div key={item.id} className="flex items-start space-x-3 p-4 bg-yellow-50 rounded-lg">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-yellow-100">
                    <span className="text-sm font-medium text-yellow-800">⚠</span>
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">Booking Needs Attention</p>
                  <p className="text-sm text-gray-500 mt-1">{item.vehicle} - {item.driver}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(item.startDatetime)} - {formatDateTime(item.endDatetime)}</p>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                  {formatStatus(item.status)}
                </span>
              </div>
            ))}
            </div>
          </div>
        )}

        {/* Vehicle Bookings Chart */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Vehicle Bookings</h2>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="last7">Last 7 days</option>
                <option value="last30">Last 30 days</option>
                <option value="next7">Next 7 days</option>
                <option value="next30">Next 30 days</option>
              </select>
            </div>
          </div>
          <div className="p-6">
            {bookingStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={bookingStats}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" name="Bookings" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-gray-500">
                No booking data available for this period
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Vehicle Utilization */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Vehicle Utilization (Last 30 Days)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License Plate</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bookings</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utilization</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {utilization.slice(0, 10).map((item) => (
                <tr key={item.vehicleId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.vehicle}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.licensePlate}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                      {formatStatus(item.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.totalBookings}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.totalHoursBooked}h</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-1 h-2 bg-gray-200 rounded-full mr-2">
                        <div
                          className="h-2 bg-blue-600 rounded-full"
                          style={{ width: `${Math.min(item.utilizationPercentage, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600">{item.utilizationPercentage}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

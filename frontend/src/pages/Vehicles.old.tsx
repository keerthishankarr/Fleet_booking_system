import { useEffect, useState } from 'react';
import { vehiclesApi } from '../api';
import type { Vehicle, CreateVehicleDto } from '../types';
import { formatDate, formatStatus, getStatusColor } from '../utils/format';

const Vehicles = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateVehicleDto>({
    licensePlate: '',
    vin: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    status: 'active',
  });

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const response = await vehiclesApi.getAll();
      setVehicles(response.data);
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await vehiclesApi.create(formData);
      setShowForm(false);
      setFormData({ licensePlate: '', vin: '', make: '', model: '', year: new Date().getFullYear(), color: '', status: 'active' });
      loadVehicles();
    } catch (error: any) {
      alert(error.message || 'Failed to create vehicle');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this vehicle?')) {
      try {
        await vehiclesApi.delete(id);
        loadVehicles();
      } catch (error: any) {
        alert(error.message || 'Failed to delete vehicle');
      }
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Loading vehicles...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Vehicles</h1>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          {showForm ? 'Cancel' : 'Add Vehicle'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">License Plate</label>
              <input type="text" required value={formData.licensePlate} onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" placeholder="ABC-123" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">VIN</label>
              <input type="text" required value={formData.vin} onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" placeholder="1HGBH41JXMN109186" maxLength={17} minLength={17} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Make</label>
              <input type="text" required value={formData.make} onChange={(e) => setFormData({ ...formData, make: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" placeholder="Toyota" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Model</label>
              <input type="text" required value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" placeholder="Camry" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Year</label>
              <input type="number" required value={formData.year} onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" min={1900} max={new Date().getFullYear() + 1} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Color (Optional)</label>
              <input type="text" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" placeholder="Silver" />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Create Vehicle</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">License Plate</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">VIN</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Make</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Model</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Year</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Color</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {vehicles.map((vehicle) => (
              <tr key={vehicle.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{vehicle.licensePlate}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono text-xs">{vehicle.vin}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vehicle.make}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vehicle.model}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vehicle.year}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vehicle.color || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap"><span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(vehicle.status)}`}>{formatStatus(vehicle.status)}</span></td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(vehicle.createdAt)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium"><button onClick={() => handleDelete(vehicle.id)} className="text-red-600 hover:text-red-900">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Vehicles;

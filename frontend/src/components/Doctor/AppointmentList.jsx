import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { appointmentAPI } from '../../utils/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

const AppointmentList = () => {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    filterAppointments();
  }, [appointments, filterStatus, searchTerm]);

  const fetchAppointments = async () => {
    try {
      const res = await appointmentAPI.getDoctorAppointments();
      setAppointments(res.data);
    } catch (error) {
      toast.error('Failed to load appointments');
      console.error('Appointments error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAppointments = () => {
    let filtered = appointments;

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(apt => apt.status === filterStatus);
    }

    // Filter by search term (patient name or email)
    if (searchTerm) {
      filtered = filtered.filter(apt =>
        apt.patientId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.patientId?.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredAppointments(filtered);
  };

  const handleStatusUpdate = async (appointmentId, status) => {
    try {
      await appointmentAPI.updateStatus(appointmentId, { status });
      toast.success(`Appointment ${status} successfully`);
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to update appointment status');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusCount = (status) => {
    return appointments.filter(apt => apt.status === status).length;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">All Appointments</h1>
              <p className="text-gray-600 mt-1">Manage and track all your patient appointments</p>
            </div>
            <Link
              to="/"
              className="flex items-center text-indigo-600 hover:text-indigo-800 font-medium"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Dashboard
            </Link>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <button
              onClick={() => setFilterStatus('all')}
              className={`p-4 rounded-lg border-2 transition-all ${
                filterStatus === 'all'
                  ? 'bg-indigo-50 border-indigo-500'
                  : 'bg-white border-gray-200 hover:border-indigo-300'
              }`}
            >
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{appointments.length}</p>
            </button>

            <button
              onClick={() => setFilterStatus('pending')}
              className={`p-4 rounded-lg border-2 transition-all ${
                filterStatus === 'pending'
                  ? 'bg-yellow-50 border-yellow-500'
                  : 'bg-white border-gray-200 hover:border-yellow-300'
              }`}
            >
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{getStatusCount('pending')}</p>
            </button>

            <button
              onClick={() => setFilterStatus('confirmed')}
              className={`p-4 rounded-lg border-2 transition-all ${
                filterStatus === 'confirmed'
                  ? 'bg-green-50 border-green-500'
                  : 'bg-white border-gray-200 hover:border-green-300'
              }`}
            >
              <p className="text-sm text-gray-600">Confirmed</p>
              <p className="text-2xl font-bold text-green-600">{getStatusCount('confirmed')}</p>
            </button>

            <button
              onClick={() => setFilterStatus('completed')}
              className={`p-4 rounded-lg border-2 transition-all ${
                filterStatus === 'completed'
                  ? 'bg-blue-50 border-blue-500'
                  : 'bg-white border-gray-200 hover:border-blue-300'
              }`}
            >
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-blue-600">{getStatusCount('completed')}</p>
            </button>

            <button
              onClick={() => setFilterStatus('cancelled')}
              className={`p-4 rounded-lg border-2 transition-all ${
                filterStatus === 'cancelled'
                  ? 'bg-red-50 border-red-500'
                  : 'bg-white border-gray-200 hover:border-red-300'
              }`}
            >
              <p className="text-sm text-gray-600">Cancelled</p>
              <p className="text-2xl font-bold text-red-600">{getStatusCount('cancelled')}</p>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by patient name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 pl-11 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <svg
              className="absolute left-3 top-3.5 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        {/* Appointments Table */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          {filteredAppointments.length === 0 ? (
            <div className="text-center py-16">
              <svg
                className="w-20 h-20 text-gray-300 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-gray-500 text-lg">
                {searchTerm || filterStatus !== 'all'
                  ? 'No appointments found matching your filters'
                  : 'No appointments yet'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date & Time
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Symptoms
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAppointments.map((apt) => (
                    <tr key={apt._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm">
                            {apt.patientId?.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {apt.patientId?.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {apt.patientId?.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 font-medium">
                          {format(new Date(apt.date), 'MMM dd, yyyy')}
                        </div>
                        <div className="text-sm text-gray-500">{apt.timeSlot}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs">
                          {apt.symptoms || 'Not specified'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getStatusColor(
                            apt.status
                          )}`}
                        >
                          {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center space-x-3">
                          {apt.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(apt._id, 'confirmed')}
                                className="text-green-600 hover:text-green-900 font-medium transition-colors"
                                title="Accept appointment"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(apt._id, 'cancelled')}
                                className="text-red-600 hover:text-red-900 font-medium transition-colors"
                                title="Reject appointment"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {apt.status === 'confirmed' && (
                            <button
                              onClick={() => handleStatusUpdate(apt._id, 'completed')}
                              className="text-blue-600 hover:text-blue-900 font-medium transition-colors"
                              title="Mark as completed"
                            >
                              Complete
                            </button>
                          )}
                          <Link
                            to={`/patient/${apt.patientId._id}`}
                            className="text-indigo-600 hover:text-indigo-900 font-medium transition-colors inline-flex items-center"
                            title="View patient profile"
                          >
                            View Profile
                            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {filteredAppointments.length > 0 && (
          <div className="mt-4 text-center text-sm text-gray-600">
            Showing {filteredAppointments.length} of {appointments.length} appointments
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentList;

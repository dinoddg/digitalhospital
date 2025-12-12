import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doctorAPI, appointmentAPI } from '../../utils/api';
import { toast } from 'react-toastify';
import { format, addDays, parseISO, isBefore, startOfDay } from 'date-fns';

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    fetchDoctor();
  }, [doctorId]);

  useEffect(() => {
    if (selectedDate) {
      fetchSlots();
    }
  }, [selectedDate]);

  const fetchDoctor = async () => {
    try {
      const res = await doctorAPI.getById(doctorId);
      setDoctor(res.data);
      // Set default date to tomorrow
      const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
      setSelectedDate(tomorrow);
    } catch (error) {
      toast.error('Failed to load doctor details');
      navigate('/doctors');
    } finally {
      setLoading(false);
    }
  };

  const fetchSlots = async () => {
    setLoadingSlots(true);
    setSelectedSlot(''); // Reset selected slot when date changes
    try {
      const res = await doctorAPI.getSlots(doctorId, selectedDate);
      setAvailableSlots(res.data.slots || []);
      if (res.data.slots?.length === 0) {
        toast.info('No slots available for this date');
      }
    } catch (error) {
      toast.error('Failed to load available slots');
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }

    if (!symptoms.trim()) {
      toast.warning('Please describe your symptoms');
      return;
    }

    setBooking(true);
    try {
      await appointmentAPI.book({
        doctorId,
        date: selectedDate,
        timeSlot: selectedSlot,
        symptoms: symptoms.trim()
      });
      toast.success('Appointment booked successfully!');
      navigate('/appointments');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to book appointment');
    } finally {
      setBooking(false);
    }
  };

  const getMinDate = () => {
    return format(addDays(new Date(), 1), 'yyyy-MM-dd');
  };

  const getMaxDate = () => {
    return format(addDays(new Date(), 30), 'yyyy-MM-dd');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg">Doctor not found</p>
          <button
            onClick={() => navigate('/doctors')}
            className="mt-4 text-indigo-600 hover:text-indigo-800"
          >
            Go back to doctors list
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <button
          onClick={() => navigate('/doctors')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Doctors
        </button>

        {/* Doctor Info Card */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 mb-8 text-white">
          <div className="flex flex-col md:flex-row md:items-center">
            <div className="bg-white bg-opacity-20 backdrop-blur-sm w-24 h-24 rounded-full flex items-center justify-center font-bold text-4xl mb-4 md:mb-0">
              {doctor?.userId?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="md:ml-6 flex-grow">
              <h1 className="text-3xl font-bold">Dr. {doctor?.userId?.name}</h1>
              <p className="text-indigo-100 text-lg mt-1">{doctor?.specialization}</p>
              <div className="flex flex-wrap gap-4 mt-3 text-sm">
                <div className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  {doctor?.qualification || 'MBBS'}
                </div>
                <div className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {doctor?.experience || 0} years experience
                </div>
              </div>
            </div>
            <div className="mt-4 md:mt-0 md:text-right">
              <p className="text-indigo-100 text-sm">Consultation Fee</p>
              <p className="text-4xl font-bold mt-1">₹{doctor?.consultationFee || 500}</p>
            </div>
          </div>
        </div>

        {/* Booking Form */}
        <form onSubmit={handleBooking} className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <svg className="w-6 h-6 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Book Appointment
          </h2>

          <div className="space-y-6">
            {/* Date Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Date *
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={getMinDate()}
                max={getMaxDate()}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Available dates: {format(addDays(new Date(), 1), 'MMM dd')} to {format(addDays(new Date(), 30), 'MMM dd, yyyy')}
              </p>
            </div>

            {/* Time Slots */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Available Time Slots *
              </label>
              
              {loadingSlots ? (
                <div className="flex justify-center items-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <svg className="w-12 h-12 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-gray-500">No slots available for this date</p>
                  <p className="text-sm text-gray-400 mt-1">Please select a different date</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {availableSlots.map((slot, index) => {
                    const slotValue = `${slot.startTime}-${slot.endTime}`;
                    const isSelected = selectedSlot === slotValue;
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setSelectedSlot(slotValue)}
                        className={`p-3 border-2 rounded-lg transition-all font-medium ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg transform scale-105'
                            : 'border-gray-300 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        <div className="text-sm">{slot.startTime}</div>
                        <div className="text-xs opacity-75">to {slot.endTime}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Symptoms */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Describe Your Symptoms *
              </label>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                rows="4"
                placeholder="Please describe your symptoms, medical concerns, or reason for consultation..."
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                This information helps the doctor prepare for your consultation
              </p>
            </div>

            {/* Booking Summary */}
            {selectedSlot && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <h3 className="font-semibold text-indigo-900 mb-2">Booking Summary</h3>
                <div className="space-y-1 text-sm text-indigo-800">
                  <p><strong>Doctor:</strong> Dr. {doctor?.userId?.name}</p>
                  <p><strong>Date:</strong> {format(parseISO(selectedDate), 'EEEE, MMMM dd, yyyy')}</p>
                  <p><strong>Time:</strong> {selectedSlot}</p>
                  <p><strong>Fee:</strong> ₹{doctor?.consultationFee || 500}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                type="submit"
                disabled={booking || !selectedSlot || !symptoms.trim()}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg hover:shadow-xl"
              >
                {booking ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Booking...
                  </span>
                ) : (
                  'Confirm Booking'
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/doctors')}
                className="flex-1 sm:flex-initial bg-gray-200 text-gray-700 px-8 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>

        {/* Important Notes */}
        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h3 className="font-semibold text-amber-900 mb-2 flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Important Notes
          </h3>
          <ul className="text-sm text-amber-800 space-y-1 ml-7">
            <li>• Please arrive 10 minutes before your scheduled time</li>
            <li>• Bring any relevant medical reports or prescriptions</li>
            <li>• You will receive a confirmation email shortly</li>
            <li>• Cancellation is allowed up to 2 hours before the appointment</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;
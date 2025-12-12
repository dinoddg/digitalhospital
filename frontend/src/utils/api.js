import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    if (error.response?.status === 423) {
      // Profile locked
      return Promise.reject({
        ...error,
        isLocked: true,
        message: error.response.data.message,
        remainingTime: error.response.data.remainingTime
      });
    }
    
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
  manageProfileLock: (data) => api.post('/auth/profile-lock', data)
};

// Doctor APIs
export const doctorAPI = {
  getAll: (params) => api.get('/doctors', { params }),
  getById: (id) => api.get(`/doctors/${id}`),
  getMyProfile: () => api.get('/doctors/profile/me'),
  updateProfile: (data) => api.put('/doctors/profile', data),
  updateAvailability: (data) => api.put('/doctors/availability', data),
  getSlots: (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } }),
  getSpecializations: () => api.get('/doctors/meta/specializations')
};

// Appointment APIs
export const appointmentAPI = {
  book: (data) => api.post('/appointments', data),
  getPatientAppointments: (status) => api.get('/appointments/patient/my-appointments', { params: { status } }),
  getDoctorAppointments: (status) => api.get('/appointments/doctor/my-appointments', { params: { status } }),
  getById: (id) => api.get(`/appointments/${id}`),
  updateStatus: (id, data) => api.patch(`/appointments/${id}/status`, data),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`)
};

// Patient APIs
export const patientAPI = {
  getProfile: () => api.get('/patients/profile'),
  updateProfile: (data) => api.put('/patients/profile', data),
  getMedicalHistory: () => api.get('/patients/medical-history'),
  updateMedicalHistory: (data) => api.put('/patients/medical-history', data),
  getDietPlan: () => api.get('/patients/diet-plan'),
  getAllDietPlans: () => api.get('/patients/diet-plans/all'),
  getPatientProfile: (patientId) => api.get(`/patients/${patientId}/profile`),
  createDietPlan: (patientId, data) => api.post(`/patients/${patientId}/diet-plan`, data),
  updateDietPlan: (planId, data) => api.put(`/patients/diet-plan/${planId}`, data)
};

// Medication APIs
export const medicationAPI = {
  getAll: (params) => api.get('/medications', { params }),
  getById: (id) => api.get(`/medications/${id}`),
  createOrder: (data) => api.post('/medications/orders', data),
  order: (data) => api.post('/medications/orders', data),
  getMyOrders: (status) => api.get('/medications/orders/my-orders', { params: { status } }),
  getOrderById: (id) => api.get(`/medications/orders/${id}`),
  cancelOrder: (id) => api.patch(`/medications/orders/${id}/cancel`),
  getCategories: () => api.get('/medications/meta/categories')
};

// Payment APIs
export const paymentAPI = {
  createAppointmentIntent: (appointmentId) => api.post('/payments/appointment/create-intent', { appointmentId }),
  confirmAppointment: (data) => api.post('/payments/appointment/confirm', data),
  createOrderIntent: (orderId) => api.post('/payments/order/create-intent', { orderId }),
  confirmOrder: (data) => api.post('/payments/order/confirm', data),
  getHistory: () => api.get('/payments/history')
};

export default api;

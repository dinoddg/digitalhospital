import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import PatientDashboard from "./components/Patient/Dashboard";
import PatientProfile from "./components/Patient/Profile";
import DoctorList from "./components/Patient/DoctorList";
import BookAppointment from "./components/Patient/BookAppointment";
import MedicalHistory from "./components/Patient/MedicalHistory";
import OrderMedication from "./components/Patient/OrderMedication";
import DietPlan from "./components/Patient/DietPlan";
import DoctorDashboard from "./components/Doctor/Dashboard";
import Availability from "./components/Doctor/Availability";
import AppointmentList from "./components/Doctor/AppointmentList";
import PatientProfileView from "./components/Doctor/PatientProfile";
import Navbar from "./components/Common/Navbar";
import ProfileLock from "./components/Common/ProfileLock";

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading, isLocked } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (isLocked) {
    return <ProfileLock />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" />;
  }

  return children;
};

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {user && <Navbar />}

        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={user ? <Navigate to="/" /> : <Login />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/" /> : <Register />}
          />

          {/* Patient Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                {user?.role === "patient" ? (
                  <PatientDashboard />
                ) : user?.role === "doctor" ? (
                  <DoctorDashboard />
                ) : (
                  <Navigate to="/login" />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute requiredRole="patient">
                <PatientProfile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctors"
            element={
              <ProtectedRoute requiredRole="patient">
                <DoctorList />
              </ProtectedRoute>
            }
          />

          <Route
            path="/book-appointment/:doctorId"
            element={
              <ProtectedRoute requiredRole="patient">
                <BookAppointment />
              </ProtectedRoute>
            }
          />

          <Route
            path="/medical-history"
            element={
              <ProtectedRoute requiredRole="patient">
                <MedicalHistory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/medications"
            element={
              <ProtectedRoute requiredRole="patient">
                <OrderMedication />
              </ProtectedRoute>
            }
          />

          <Route
            path="/diet-plan"
            element={
              <ProtectedRoute requiredRole="patient">
                <DietPlan />
              </ProtectedRoute>
            }
          />

          {/* Doctor Routes */}
          <Route
            path="/appointments"
            element={
              <ProtectedRoute requiredRole="doctor">
                <AppointmentList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/availability"
            element={
              <ProtectedRoute requiredRole="doctor">
                <Availability />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/:patientId"
            element={
              <ProtectedRoute requiredRole="doctor">
                <PatientProfileView />
              </ProtectedRoute>
            }
          />

          {/* 404 Route */}
          <Route
            path="*"
            element={
              <div className="min-h-screen flex items-center justify-center">
                <h1 className="text-2xl">404 - Page Not Found</h1>
              </div>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

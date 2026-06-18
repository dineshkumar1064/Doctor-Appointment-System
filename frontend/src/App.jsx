import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

import FindDoctors from './pages/FindDoctors';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import RegisterChoice from './pages/auth/RegisterChoice';
import RegisterPatient from './pages/auth/RegisterPatient';
import RegisterDoctor from './pages/auth/RegisterDoctor';

import DoctorProfilePage from './pages/user/DoctorProfilePage';
import MyAppointments from './pages/user/MyAppointments';
import AppointmentDetailPatient from './pages/user/AppointmentDetailPatient';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorProfileEditor from './pages/doctor/DoctorProfileEditor';
import DoctorSlots from './pages/doctor/DoctorSlots';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorAppointmentDetail from './pages/doctor/DoctorAppointmentDetail';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDoctorApprovals from './pages/admin/AdminDoctorApprovals';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAppointments from './pages/admin/AdminAppointments';
import AdminSettings from './pages/admin/AdminSettings';

function App() {
  const { user, loading } = useAuth();

  // Doctors/admins land on their own dashboard rather than the public
  // doctor-finder homepage. Patients (and guests) stay on "/" - it IS their
  // home now, since browsing/searching doctors no longer requires login.
  if (!loading && user && user.role !== 'patient') {
    const home = { doctor: '/doctor', admin: '/admin' }[user.role];
    if (window.location.pathname === '/') return <Navigate to={home} replace />;
  }

  return (
    <Routes>
      {/* Public - no login required to browse or view a doctor's profile */}
      <Route path="/" element={<Home />} />
      <Route path="/doctors" element={<FindDoctors />} />
      <Route path="/doctors/:id" element={<DoctorProfilePage />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterChoice />} />
      <Route path="/register/patient" element={<RegisterPatient />} />
      <Route path="/register/doctor" element={<RegisterDoctor />} />

      {/* Patient - personal data, login required */}
      <Route path="/app/appointments" element={<ProtectedRoute roles={['patient']}><MyAppointments /></ProtectedRoute>} />
      <Route path="/app/appointments/:id" element={<ProtectedRoute roles={['patient']}><AppointmentDetailPatient /></ProtectedRoute>} />

      {/* Doctor */}
      <Route path="/doctor" element={<ProtectedRoute roles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
      <Route path="/doctor/profile" element={<ProtectedRoute roles={['doctor']}><DoctorProfileEditor /></ProtectedRoute>} />
      <Route path="/doctor/slots" element={<ProtectedRoute roles={['doctor']}><DoctorSlots /></ProtectedRoute>} />
      <Route path="/doctor/appointments" element={<ProtectedRoute roles={['doctor']}><DoctorAppointments /></ProtectedRoute>} />
      <Route path="/doctor/appointments/:id" element={<ProtectedRoute roles={['doctor']}><DoctorAppointmentDetail /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/doctors" element={<ProtectedRoute roles={['admin']}><AdminDoctorApprovals /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/appointments" element={<ProtectedRoute roles={['admin']}><AdminAppointments /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute roles={['admin']}><AdminSettings /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

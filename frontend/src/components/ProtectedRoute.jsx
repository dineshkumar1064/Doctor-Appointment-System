import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from './LoadingScreen';

// Usage: <ProtectedRoute roles={['patient']}><MyAppointments /></ProtectedRoute>
// Omit `roles` to just require "logged in, any role".
const ProtectedRoute = ({ roles, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const home = { patient: '/', doctor: '/doctor', admin: '/admin' }[user.role] || '/';
    return <Navigate to={home} replace />;
  }

  return children;
};

export default ProtectedRoute;

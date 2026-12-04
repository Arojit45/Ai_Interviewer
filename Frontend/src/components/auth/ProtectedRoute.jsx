import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCandidate } from '../../store/useCandidate';

export function ProtectedRoute() {
  const { isAuthenticated } = useCandidate();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

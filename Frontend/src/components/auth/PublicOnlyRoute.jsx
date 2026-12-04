import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCandidate } from '../../store/useCandidate';

export function PublicOnlyRoute() {
  const { isAuthenticated } = useCandidate();
  const location = useLocation();

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}

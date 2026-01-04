import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  // 1. If Auth is still loading, SHOW A SPINNER. 
  // If you remove this, it will kick you to login before checking if you are actually logged in.
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // 2. If loading is finished and there is NO user, kick them to Login.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. If user exists, let them see the page.
  return <Outlet />;
}
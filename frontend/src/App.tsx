import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

import AdminDashboard from './pages/AdminDashboard';

// Dummy Pages (To be built out fully)
const Login = () => <div className="p-10 text-center"><h1 className="text-3xl text-primary font-bold">Login Page</h1></div>;
const Signup = () => <div className="p-10 text-center"><h1 className="text-3xl text-primary font-bold">Signup Page</h1></div>;
const Dashboard = () => {
  const logout = useAuthStore((state) => state.logout);
  return (
    <div className="p-10 text-center">
      <h1 className="text-3xl text-primary font-bold">LMS Dashboard</h1>
      <button onClick={logout} className="mt-4 px-4 py-2 bg-red-500 text-white rounded">Logout</button>
    </div>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children, requiredRoles }: { children: React.ReactNode, requiredRoles?: string[] }) => {
  const { isAuthenticated, user } = useAuthStore((state) => state);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requiredRoles && user && !requiredRoles.includes(user.role)) {
    return <div className="p-10 text-center text-red-500">Access Denied</div>;
  }
  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route 
          path="/admin/users" 
          element={
            <ProtectedRoute requiredRoles={['ADMIN', 'SUPER_ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/*" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

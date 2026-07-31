import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import CoursePlayer from './pages/CoursePlayer';
import Calendar from './pages/Calendar';
import LiveRoom from './pages/LiveRoom';

// Dummy Pages (To be built out fully)
const Login = () => <div className="p-10 text-center"><h1 className="text-3xl text-primary font-bold">Login Page</h1></div>;
const Signup = () => <div className="p-10 text-center"><h1 className="text-3xl text-primary font-bold">Signup Page</h1></div>;

const Dashboard = () => {
  const { user, logout } = useAuthStore((state) => state);
  
  if (!user) return null;

  return (
    <div>
      <div className="bg-gray-800 text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">
          <Link to="/">Code & Coffee LMS</Link>
        </h1>
        <div className="flex gap-4 items-center">
          <Link to="/calendar" className="text-sm font-bold hover:text-gray-300">Calendar</Link>
          <span>Welcome, {user.name} ({user.role})</span>
          <button onClick={logout} className="px-4 py-2 bg-red-500 rounded text-sm font-bold hover:bg-red-600">Logout</button>
        </div>
      </div>
      
      {user.role === 'TEACHER' ? <TeacherDashboard /> : <StudentDashboard />}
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
    <Router>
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
          path="/player/:id" 
          element={
            <ProtectedRoute>
              <CoursePlayer />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/calendar" 
          element={
            <ProtectedRoute>
              <Calendar />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/live/:id" 
          element={
            <ProtectedRoute>
              <LiveRoom />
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
    </Router>
  );
}

export default App;

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';

const AuthLayout = () => {
  const { isAuthenticated } = useAuthStore();

  // If already authenticated, redirect to home/dashboard
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="auth-container">
      <Outlet />
    </div>
  );
};

export default AuthLayout;

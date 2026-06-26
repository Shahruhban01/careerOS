import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import ForgotPassword from '../pages/ForgotPassword.jsx';
import ResetPassword from '../pages/ResetPassword.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Profile from '../pages/Profile.jsx';
import AiIntelligence from '../pages/AiIntelligence.jsx';
import MockPage from '../pages/MockPage.jsx';
import Resumes from '../pages/Resumes.jsx';
import Jobs from '../pages/Jobs.jsx';
import Interviews from '../pages/Interviews.jsx';
import Companies from '../pages/Companies.jsx';
import Documents from '../pages/Documents.jsx';
import JobDiscovery from '../pages/JobDiscovery.jsx';
import Analytics from '../pages/Analytics.jsx';
import CareerCoach from '../pages/CareerCoach.jsx';
import Settings from '../pages/Settings.jsx';
import AdminPanel from '../pages/AdminPanel.jsx';
import Roadmap from '../pages/Roadmap.jsx';

const AppRouter = () => {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      {/* Admin/Dashboard Routes */}
      <Route element={<AdminLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/resumes" element={<Resumes />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/interviews" element={<Interviews />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/discovery" element={<JobDiscovery />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/ai-intelligence" element={<AiIntelligence />} />
        <Route path="/career-coach" element={<CareerCoach />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/roadmap" element={<Roadmap />} />
        {/* Catch-all redirects to Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default AppRouter;

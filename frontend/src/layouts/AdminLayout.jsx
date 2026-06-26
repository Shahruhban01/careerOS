import React, { useState, useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';
import Loader from '../components/Loader.jsx';

const AdminLayout = () => {
  const { isAuthenticated, user, fetchMe } = useAuthStore();
  const [sidebarActive, setSidebarActive] = useState(false);
  const [fetching, setFetching] = useState(!user);

  useEffect(() => {
    const initUser = async () => {
      if (isAuthenticated && !user) {
        try {
          await fetchMe();
        } catch (error) {
          console.error('Failed to fetch user session details:', error);
        }
      }
      setFetching(false);
    };
    initUser();
  }, [isAuthenticated, user, fetchMe]);

  const toggleSidebar = () => {
    setSidebarActive(!sidebarActive);
  };

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Show full page spinner during profile resolution
  if (fetching) {
    return <Loader fullPage={true} />;
  }

  return (
    <div className="admin-layout">
      <Sidebar active={sidebarActive} toggleSidebar={toggleSidebar} />
      <Navbar toggleSidebar={toggleSidebar} sidebarActive={sidebarActive} />
      <main className="main-wrapper">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;

import React, { useState, useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';
import Loader from '../components/Loader.jsx';

const AdminLayout = () => {
  const { isAuthenticated, user, fetchMe } = useAuthStore();
  const [sidebarActive, setSidebarActive] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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
    if (window.innerWidth < 992) {
      setSidebarActive(!sidebarActive);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

  const closeSidebarMobile = () => {
    setSidebarActive(false);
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
    <div className={`admin-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar active={sidebarActive} toggleSidebar={toggleSidebar} closeSidebarMobile={closeSidebarMobile} />
      <Navbar toggleSidebar={toggleSidebar} sidebarActive={sidebarActive} />
      
      {/* Mobile Backdrop */}
      {sidebarActive && (
        <div
          className="modal-backdrop fade show d-lg-none"
          onClick={closeSidebarMobile}
          style={{ zIndex: 1025, cursor: 'pointer' }}
        ></div>
      )}

      <main className="main-wrapper">
        <div className="container-fluid p-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;

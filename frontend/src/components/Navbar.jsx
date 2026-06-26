import React from 'react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';

const Navbar = ({ toggleSidebar, sidebarActive }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, clearAuth } = useAuthStore();
  const { addToast } = useToast();

  const handleLogout = () => {
    clearAuth();
    addToast('Logged out successfully', 'success');
  };

  return (
    <nav className="navbar glass-navbar d-flex align-items-center justify-content-between">
      <div className="d-flex align-items-center gap-3">
        <button
          className="btn btn-glass-secondary d-lg-none p-2 border-0"
          onClick={toggleSidebar}
          aria-label="Toggle Navigation"
        >
          <i className={`bi ${sidebarActive ? 'bi-x-lg' : 'bi-list'}`} style={{ fontSize: '1.5rem' }}></i>
        </button>
        <span className="fs-5 fw-semibold text-gradient">CareerOS</span>
      </div>

      <div className="d-flex align-items-center gap-3">
        {/* Theme Toggle */}
        <button
          className="btn btn-glass-secondary p-2 rounded-circle d-flex align-items-center justify-content-center"
          onClick={toggleTheme}
          style={{ width: '40px', height: '40px' }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <i className={`bi ${theme === 'dark' ? 'bi-sun-fill text-warning' : 'bi-moon-stars-fill text-primary'}`}></i>
        </button>

        {/* Notifications */}
        <div className="position-relative">
          <button
            className="btn btn-glass-secondary p-2 rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '40px', height: '40px' }}
            title="Notifications"
          >
            <i className="bi bi-bell-fill"></i>
            <span className="notification-badge"></span>
          </button>
        </div>

        {/* User Info */}
        {user && (
          <div className="dropdown">
            <button
              className="btn btn-glass-secondary dropdown-toggle d-flex align-items-center gap-2"
              type="button"
              id="userDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              style={{ borderRadius: '12px' }}
            >
              <i className="bi bi-person-circle fs-5"></i>
              <span className="d-none d-md-inline" style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.email}
              </span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end glass-panel border-theme p-2 mt-2" aria-labelledby="userDropdown" style={{ minWidth: '200px' }}>
              <li>
                <div className="px-3 py-2 text-color-secondary small border-bottom border-theme mb-2 pb-2">
                  Role: Applicant
                </div>
              </li>
              <li>
                <button className="dropdown-item rounded-3 text-color-primary sidebar-link border-0 w-100 text-start" style={{ background: 'transparent' }}>
                  <i className="bi bi-person-fill me-2"></i> Profile Details
                </button>
              </li>
              <li>
                <hr className="dropdown-divider border-theme" />
              </li>
              <li>
                <button
                  onClick={handleLogout}
                  className="dropdown-item rounded-3 text-danger border-0 w-100 text-start d-flex align-items-center gap-2"
                  style={{ background: 'transparent' }}
                >
                  <i className="bi bi-box-arrow-right"></i> Logout
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;

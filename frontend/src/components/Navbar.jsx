import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';

const Navbar = ({ toggleSidebar, sidebarActive }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, clearAuth } = useAuthStore();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuth();
    addToast('Logged out successfully', 'success');
  };

  const notificationItems = [
    { id: 1, text: 'ATS Score analyzed for Google Resume: 82/100', time: '10m ago', icon: 'bi-cpu' },
    { id: 2, text: 'Added Apple Job Application to Wishlist', time: '2h ago', icon: 'bi-briefcase' },
    { id: 3, text: 'Welcome to CareerOS!', time: '1d ago', icon: 'bi-rocket' },
  ];

  return (
    <nav className="navbar app-navbar px-3 py-0">
      {/* Sidebar Toggle & App Title */}
      <div className="d-flex align-items-center gap-2">
        <button
          className="btn btn-sm btn-outline-secondary p-0 border-0 d-lg-none"
          onClick={toggleSidebar}
          aria-label="Toggle Sidebar"
          style={{ width: '28px', height: '28px' }}
        >
          <i className={`bi ${sidebarActive ? 'bi-x-lg' : 'bi-list'} fs-5`}></i>
        </button>
        <span className="fw-semibold text-color-primary d-none d-md-inline" style={{ fontSize: '0.825rem' }}>
          Applicant Portal
        </span>
      </div>

      {/* Global Search Bar */}
      <div className="d-none d-lg-flex align-items-center flex-grow-1 mx-3" style={{ maxWidth: '320px' }}>
        <div className="input-group input-group-sm">
          <span className="input-group-text bg-transparent border-secondary-subtle text-color-muted py-0.5">
            <i className="bi bi-search" style={{ fontSize: '0.75rem' }}></i>
          </span>
          <input
            type="text"
            className="form-control bg-transparent py-0.5"
            placeholder="Quick Search... (⌘K)"
            style={{ fontSize: '0.75rem' }}
            disabled
          />
        </div>
      </div>

      {/* Actions */}
      <div className="d-flex align-items-center gap-2 ms-auto">
        {/* Quick Add Actions */}
        <div className="dropdown">
          <button
            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1 dropdown-toggle py-1"
            type="button"
            id="quickActionsDropdown"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            style={{ fontSize: '0.75rem' }}
          >
            <i className="bi bi-plus-lg"></i>
            <span className="d-none d-md-inline">Quick Action</span>
          </button>
          <ul className="dropdown-menu dropdown-menu-end shadow p-1 mt-1 border" aria-labelledby="quickActionsDropdown" style={{ fontSize: '0.78rem' }}>
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => navigate('/jobs')}>
                <i className="bi bi-briefcase me-2 text-color-secondary"></i> Add Job Tracker
              </button>
            </li>
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => navigate('/resumes')}>
                <i className="bi bi-file-earmark-arrow-up me-2 text-color-secondary"></i> Upload Resume
              </button>
            </li>
          </ul>
        </div>

        {/* Theme Toggle */}
        <button
          className="btn btn-sm btn-outline-secondary p-0 rounded-circle d-flex align-items-center justify-content-center"
          onClick={toggleTheme}
          style={{ width: '28px', height: '28px' }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <i className={`bi ${theme === 'dark' ? 'bi-sun text-warning' : 'bi-moon text-primary'}`} style={{ fontSize: '0.85rem' }}></i>
        </button>

        {/* Notifications Dropdown */}
        <div className="dropdown">
          <button
            className="btn btn-sm btn-outline-secondary p-0 rounded-circle d-flex align-items-center justify-content-center position-relative"
            type="button"
            id="notificationsDropdown"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            style={{ width: '28px', height: '28px' }}
            title="Notifications"
          >
            <i className="bi bi-bell" style={{ fontSize: '0.85rem' }}></i>
            <span className="notification-badge"></span>
          </button>
          <ul 
            className="dropdown-menu dropdown-menu-end shadow p-0 mt-1 border" 
            aria-labelledby="notificationsDropdown" 
            style={{ width: '280px', fontSize: '0.78rem' }}
          >
            <li className="p-2 border-bottom bg-body-secondary d-flex justify-content-between align-items-center">
              <span className="fw-semibold text-color-primary">Notifications</span>
              <span className="badge bg-primary text-white rounded-pill">3 New</span>
            </li>
            {notificationItems.map((item) => (
              <li key={item.id} className="border-bottom">
                <div className="dropdown-item p-2.5 d-flex gap-2 text-wrap align-items-start" style={{ whiteSpace: 'normal', cursor: 'default' }}>
                  <i className={`bi ${item.icon} text-primary fs-6 mt-0.5`}></i>
                  <div>
                    <p className="text-color-primary mb-0.5" style={{ fontSize: '0.75rem', lineHeight: 1.3 }}>{item.text}</p>
                    <span className="text-color-muted small" style={{ fontSize: '0.68rem' }}>{item.time}</span>
                  </div>
                </div>
              </li>
            ))}
            <li className="text-center p-1.5">
              <button className="btn btn-link btn-sm text-decoration-none text-color-secondary p-0" style={{ fontSize: '0.72rem' }} onClick={() => navigate('/')}>
                View All Activity
              </button>
            </li>
          </ul>
        </div>

        {/* User Account Dropdown */}
        {user && (
          <div className="dropdown">
            <button
              className="btn btn-sm btn-outline-secondary dropdown-toggle d-flex align-items-center gap-1.5 py-1"
              type="button"
              id="userDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              style={{ fontSize: '0.75rem' }}
            >
              <i className="bi bi-person"></i>
              <span className="d-none d-md-inline text-truncate" style={{ maxWidth: '80px' }}>
                {user.email.split('@')[0]}
              </span>
            </button>
            <ul 
              className="dropdown-menu dropdown-menu-end shadow p-1 mt-1 border" 
              aria-labelledby="userDropdown" 
              style={{ minWidth: '160px', fontSize: '0.78rem' }}
            >
              <li className="px-2.5 py-1.5 border-bottom mb-1">
                <span className="d-block text-color-muted" style={{ fontSize: '0.65rem' }}>Logged in as</span>
                <span className="fw-semibold text-color-primary text-truncate d-block" style={{ fontSize: '0.75rem' }}>{user.email}</span>
              </li>
              <li>
                <button className="dropdown-item rounded py-1.5" onClick={() => navigate('/profile')}>
                  <i className="bi bi-person-gear me-2 text-color-secondary"></i> My Profile
                </button>
              </li>
              <li>
                <hr className="dropdown-divider my-1" />
              </li>
              <li>
                <button
                  onClick={handleLogout}
                  className="dropdown-item rounded py-1.5 text-danger d-flex align-items-center gap-2"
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

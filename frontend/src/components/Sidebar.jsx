import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = ({ active, toggleSidebar }) => {
  const menuItems = [
    { path: '/', label: 'Dashboard', icon: 'bi-grid-1x2-fill' },
    { path: '/profile', label: 'My Profile', icon: 'bi-person-badge-fill' },
    { path: '/resumes', label: 'Resume Vault', icon: 'bi-file-earmark-pdf-fill' },
    { path: '/jobs', label: 'Job Tracker', icon: 'bi-briefcase-fill' },
    { path: '/interviews', label: 'Interviews', icon: 'bi-chat-dots-fill' },
    { path: '/documents', label: 'Documents', icon: 'bi-folder-fill' },
    { path: '/ai-sandbox', label: 'AI Sandbox', icon: 'bi-cpu-fill' },
  ];

  return (
    <aside className={`glass-sidebar ${active ? 'active' : ''}`}>
      <div className="d-flex align-items-center gap-2 mb-4 px-2">
        <i className="bi bi-rocket-takeoff-fill fs-3 text-gradient"></i>
        <span className="fs-4 fw-bold text-gradient">CareerOS</span>
      </div>

      <div className="d-flex flex-column justify-content-between h-75">
        <nav className="nav flex-column mt-2">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={toggleSidebar}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <i className={`bi ${item.icon}`}></i>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-2 mt-auto">
          <div className="glass-panel p-3 border-theme" style={{ borderRadius: '12px', fontSize: '0.85rem' }}>
            <span className="fw-semibold d-block text-color-primary mb-1">CareerOS</span>
            <span className="text-color-secondary d-block mb-2">Phase 3 active · 3 of 15 done</span>
            <div className="progress" style={{ height: '6px', background: 'rgba(255,255,255,0.05)' }}>
              <div className="progress-bar" role="progressbar" style={{ width: '27%', background: 'var(--accent-gradient)' }} aria-valuenow="27" aria-valuemin="0" aria-valuemax="100"></div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

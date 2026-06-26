import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = ({ active, toggleSidebar, closeSidebarMobile }) => {
  const groups = [
    {
      title: 'Workspace',
      items: [
        { path: '/', label: 'Dashboard', icon: 'bi-grid-1x2' },
        { path: '/discovery', label: 'Job Discovery', icon: 'bi-binoculars' },
        { path: '/jobs', label: 'Job Tracker', icon: 'bi-briefcase' },
        { path: '/interviews', label: 'Interviews', icon: 'bi-calendar4-event' },
        { path: '/companies', label: 'Company CRM', icon: 'bi-building' },
        { path: '/documents', label: 'Documents', icon: 'bi-folder2' },
        { path: '/analytics', label: 'Analytics', icon: 'bi-graph-up' },
      ],
    },
    {
      title: 'Tools & AI',
      items: [
        { path: '/resumes', label: 'Resume Vault', icon: 'bi-file-earmark-pdf' },
        { path: '/ai-intelligence', label: 'AI Intelligence', icon: 'bi-cpu' },
        { path: '/career-coach', label: 'Career Coach', icon: 'bi-mortarboard' },
      ],
    },
    {
      title: 'Account',
      items: [
        { path: '/profile', label: 'My Profile', icon: 'bi-person' },
        { path: '/settings', label: 'Settings', icon: 'bi-gear' },
        { path: '/admin', label: 'Admin Panel', icon: 'bi-shield-lock' },
        { path: '/roadmap', label: 'Roadmap', icon: 'bi-signpost-split' },
      ],
    },
  ];

  const handleLinkClick = () => {
    if (closeSidebarMobile) {
      closeSidebarMobile();
    }
  };

  return (
    <aside className={`app-sidebar ${active ? 'active' : ''}`}>
      {/* Brand Header */}
      <div className="d-flex align-items-center gap-2 mb-3 px-2 py-1">
        <div 
          className="d-flex align-items-center justify-content-center rounded bg-primary text-white" 
          style={{ width: '26px', height: '26px' }}
        >
          <i className="bi bi-rocket-takeoff" style={{ fontSize: '0.85rem' }}></i>
        </div>
        <span className="fw-bold text-color-primary" style={{ fontSize: '0.9rem', letterSpacing: '-0.01em' }}>CareerOS</span>
      </div>

      {/* Sidebar Navigation Links */}
      <div className="d-flex flex-column justify-content-between flex-grow-1 overflow-y-auto mt-2">
        <div className="pe-1">
          {groups.map((group, groupIdx) => (
            <div key={groupIdx} className="mb-3">
              <span 
                className="text-uppercase text-color-muted fw-bold d-block px-2.5 mb-1" 
                style={{ fontSize: '0.625rem', letterSpacing: '0.06em' }}
              >
                {group.title}
              </span>
              <nav className="nav flex-column gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={handleLinkClick}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  >
                    <i className={`bi ${item.icon}`}></i>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Minimal Progress Widget */}
        <div className="px-1 mt-auto">
          <div className="border bg-body-secondary p-2.5 rounded-2" style={{ fontSize: '0.75rem' }}>
            <span className="fw-semibold d-block text-color-primary mb-0.5">Build Roadmap</span>
            <span className="text-color-secondary d-block mb-1.5" style={{ fontSize: '0.68rem' }}>
              Complete · 15 of 15 done
            </span>
            <div className="progress" style={{ height: '4px', backgroundColor: 'var(--bs-body-bg)' }}>
              <div 
                className="progress-bar bg-success" 
                role="progressbar" 
                style={{ width: '100%' }} 
                aria-valuenow="100" 
                aria-valuemin="0" 
                aria-valuemax="100"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

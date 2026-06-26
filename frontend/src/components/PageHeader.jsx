import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NotificationWidget from './NotificationWidget.jsx';

const PageHeader = ({ title, subtitle, breadcrumbs = [], actions, backPath }) => {
  const navigate = useNavigate();

  return (
    <div className="d-flex flex-column mb-3">
      {/* Breadcrumb Navigation */}
      {breadcrumbs.length > 0 && (
        <nav aria-label="breadcrumb" className="mb-1 d-flex justify-content-between align-items-center">
          <ol className="breadcrumb mb-0" style={{ fontSize: '0.72rem' }}>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return isLast ? (
                <li key={idx} className="breadcrumb-item active text-color-muted" aria-current="page">
                  {crumb.label}
                </li>
              ) : (
                <li key={idx} className="breadcrumb-item">
                  <Link to={crumb.path} className="text-color-secondary text-decoration-none">
                    {crumb.label}
                  </Link>
                </li>
              );
            })}
          </ol>
          {/* Always show notification widget on top right */}
          <div className="d-none d-sm-block">
             <NotificationWidget />
          </div>
        </nav>
      )}

      {/* Header Content */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
        <div className="d-flex align-items-center w-100 justify-content-between justify-content-sm-start">
          <div className="d-flex align-items-center">
            {backPath && (
              <button
                onClick={() => navigate(backPath)}
                className="btn btn-sm btn-outline-secondary p-0 me-2 rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: '24px', height: '24px' }}
                title="Go Back"
              >
                <i className="bi bi-arrow-left" style={{ fontSize: '0.8rem' }}></i>
              </button>
            )}
            <div>
              <h1 className="h4 fw-bold text-color-primary m-0" style={{ letterSpacing: '-0.025em' }}>
                {title}
              </h1>
              {subtitle && (
                <p className="text-color-secondary mb-0" style={{ fontSize: '0.78rem' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {/* Mobile Notification Widget */}
          <div className="d-sm-none">
            <NotificationWidget />
          </div>
        </div>

        {actions && <div className="d-flex gap-1.5 align-items-center flex-wrap mt-2 mt-sm-0">{actions}</div>}
      </div>
      <hr className="border-theme mt-2 mb-0" style={{ opacity: 0.5 }} />
    </div>
  );
};

export default PageHeader;

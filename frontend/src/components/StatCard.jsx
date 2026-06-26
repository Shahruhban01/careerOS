import React from 'react';

const StatCard = ({ label, value, icon, color = 'var(--bs-primary)', subtitle, onClick, trend }) => {
  const isClickable = !!onClick;
  
  return (
    <div
      className={`card p-2.5 d-flex flex-row align-items-center justify-content-between h-100 ${isClickable ? 'cursor-pointer' : ''}`}
      onClick={onClick}
      style={{
        borderColor: 'var(--bs-border-color)',
        transition: isClickable ? 'border-color 0.1s ease-in-out' : 'none',
      }}
      onMouseEnter={(e) => {
        if (isClickable) e.currentTarget.style.borderColor = 'var(--bs-primary)';
      }}
      onMouseLeave={(e) => {
        if (isClickable) e.currentTarget.style.borderColor = 'var(--bs-border-color)';
      }}
    >
      <div className="overflow-hidden">
        <span className="text-color-muted d-block mb-1 text-uppercase fw-semibold" style={{ fontSize: '0.625rem', letterSpacing: '0.04em' }}>
          {label}
        </span>
        <span className="fw-bold text-color-primary lh-1 d-block mb-1" style={{ fontSize: '1.4rem', letterSpacing: '-0.02em' }}>
          {value ?? 0}
        </span>
        
        {trend !== undefined && (
          <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.72rem', color: trend >= 0 ? 'var(--bs-success)' : 'var(--bs-danger)' }}>
            <i className={`bi bi-graph-${trend >= 0 ? 'up' : 'down'}`}></i>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
        
        {subtitle && !trend && (
          <span className="text-color-muted d-block text-truncate" style={{ fontSize: '0.7rem' }} title={subtitle}>
            {subtitle}
          </span>
        )}
      </div>

      <div
        className="d-flex align-items-center justify-content-center rounded flex-shrink-0"
        style={{
          width: '34px',
          height: '34px',
          backgroundColor: 'var(--bs-body-bg)',
          color: color.startsWith('var') ? color : 'var(--bs-primary)',
          border: '1px solid var(--bs-border-color)',
        }}
      >
        <i className={`bi ${icon}`} style={{ fontSize: '1rem' }}></i>
      </div>
    </div>
  );
};

export default StatCard;

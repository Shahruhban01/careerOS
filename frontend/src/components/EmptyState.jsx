import React from 'react';

const EmptyState = ({ icon = 'bi-search', title = 'No data found', message, actionLabel, onAction }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center p-5 border border-dashed rounded-3" style={{ borderStyle: 'dashed', borderWidth: '2px', borderColor: 'var(--border-color)' }}>
      <div 
        className="d-flex align-items-center justify-content-center rounded-circle mb-3" 
        style={{ width: '64px', height: '64px', backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)' }}
      >
        <i className={`bi ${icon} fs-2`}></i>
      </div>
      <h6 className="fw-bold text-color-primary mb-1">{title}</h6>
      {message && <p className="text-color-muted small mb-3 max-w-md" style={{ maxWidth: '320px' }}>{message}</p>}
      {actionLabel && onAction && (
        <button className="btn btn-primary d-flex align-items-center gap-2" onClick={onAction}>
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

export default EmptyState;

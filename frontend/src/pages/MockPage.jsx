import React from 'react';

const MockPage = ({ title, phase }) => {
  return (
    <div className="card glass-card text-center p-5 my-4">
      <div className="mb-4">
        <i className="bi bi-cone-striped text-warning animate-bounce" style={{ fontSize: '4rem' }}></i>
      </div>
      <h2 className="fw-bold text-gradient mb-2">{title}</h2>
      <p className="text-color-secondary mb-4">
        This view is scheduled to be implemented in <strong>{phase}</strong> of the CareerOS development roadmap.
      </p>
      <div className="d-flex justify-content-center">
        <span className="badge glass-panel border-theme text-color-primary px-3 py-2">
          Status: In Design Backlog
        </span>
      </div>
    </div>
  );
};

export default MockPage;

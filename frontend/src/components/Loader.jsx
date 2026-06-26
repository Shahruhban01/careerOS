import React from 'react';

const Loader = ({ fullPage = false }) => {
  if (fullPage) {
    return (
      <div className="d-flex align-items-center justify-content-center position-fixed top-0 start-0 w-100 h-100" style={{ backgroundColor: 'var(--bg-app)', zIndex: 9999 }}>
        <div className="career-spinner"></div>
      </div>
    );
  }

  return (
    <div className="spinner-container">
      <div className="career-spinner"></div>
    </div>
  );
};

export default Loader;

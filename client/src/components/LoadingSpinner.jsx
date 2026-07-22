import React from 'react';

const LoadingSpinner = ({ fullPage = true }) => {
  const spinnerContent = (
    <div className="d-flex flex-column align-items-center justify-content-center">
      <div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <p className="mt-3 text-secondary" style={{ letterSpacing: '0.1em', fontSize: '0.9rem' }}>
        LOADING PLATFORM DATA...
      </p>
    </div>
  );

  if (fullPage) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh', width: '100%' }}>
        {spinnerContent}
      </div>
    );
  }

  return spinnerContent;
};

export default LoadingSpinner;

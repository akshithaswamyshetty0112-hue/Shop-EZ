import React from 'react';

const Footer = () => {
  return (
    <footer className="footer mt-auto py-4" style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
      <div className="container text-center">
        <p className="text-muted mb-1 small">&copy; {new Date().getFullYear()} StockTradeX Platform. All rights reserved.</p>
        <p className="text-muted small mb-0" style={{ fontSize: '0.75rem' }}>
          Simulated trading platform. Historical data generated dynamically. Real-time updates utilize the Finnhub fallback simulation.
        </p>
      </div>
    </footer>
  );
};

export default Footer;

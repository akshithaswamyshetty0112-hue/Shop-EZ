import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown } from 'lucide-react';

const StockCard = ({ stock }) => {
  const navigate = useNavigate();
  const prevPriceRef = useRef(stock.currentPrice);
  const [flashClass, setFlashClass] = useState('');

  const { symbol, companyName, currentPrice, dayChange, dayChangePercent } = stock;
  const isPositive = dayChange >= 0;

  useEffect(() => {
    if (stock.currentPrice > prevPriceRef.current) {
      setFlashClass('flash-up');
      const timer = setTimeout(() => setFlashClass(''), 1000);
      prevPriceRef.current = stock.currentPrice;
      return () => clearTimeout(timer);
    } else if (stock.currentPrice < prevPriceRef.current) {
      setFlashClass('flash-down');
      const timer = setTimeout(() => setFlashClass(''), 1000);
      prevPriceRef.current = stock.currentPrice;
      return () => clearTimeout(timer);
    }
  }, [stock.currentPrice]);

  return (
    <div 
      onClick={() => navigate(`/stocks/${symbol}`)}
      className={`glass-card h-100 cursor-pointer d-flex flex-column justify-content-between ${flashClass}`}
      style={{ cursor: 'pointer', transition: 'var(--transition-smooth)' }}
    >
      <div>
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <h5 className="mb-0 fw-bold">{symbol}</h5>
            <p className="text-secondary small text-truncate mb-0" style={{ maxWidth: '140px' }}>
              {companyName}
            </p>
          </div>
          <span className={`badge badge-custom d-flex align-items-center ${isPositive ? 'badge-approved' : 'badge-rejected'}`}>
            {isPositive ? <TrendingUp size={12} className="me-1" /> : <TrendingDown size={12} className="me-1" />}
            {isPositive ? '+' : ''}{dayChangePercent.toFixed(2)}%
          </span>
        </div>
        
        <div className="mt-3">
          <h3 className="mb-1 fw-bold">
            ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p className={`small mb-0 fw-medium ${isPositive ? 'text-success' : 'text-danger'}`}>
            {isPositive ? '+' : ''}${dayChange.toFixed(2)} Today
          </p>
        </div>
      </div>
      
      <div className="mt-3 pt-2 border-top border-secondary border-opacity-10 d-flex justify-content-between align-items-center text-secondary small">
        <span>Sector: {stock.sector || 'General'}</span>
        <span className="text-primary" style={{ fontSize: '0.8rem' }}>View Chart &rarr;</span>
      </div>
    </div>
  );
};

export default StockCard;

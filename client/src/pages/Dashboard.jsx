import React, { useState, useEffect } from 'react';
import { stocksAPI } from '../services/api';
import StockCard from '../components/StockCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { Search, SlidersHorizontal, TrendingUp, ArrowUpRight, ArrowDownRight, Award } from 'lucide-react';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  
  const sectors = [
    'Technology',
    'Consumer Cyclical',
    'Communication Services',
    'Financial Services',
    'Consumer Defensive'
  ];

  // Fetch stocks
  const fetchStocks = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await stocksAPI.getAll(search, sector);
      if (res.data.success) {
        setStocks(res.data.data);
      }
    } catch (error) {
      console.error('Error loading stocks:', error);
      toast.error('Failed to load real-time stock data.');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  // Run search/filter
  useEffect(() => {
    fetchStocks(true);
  }, [search, sector]);

  // Real-time polling every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStocks(false); // poll silently without full loading spinner
    }, 10000);

    return () => clearInterval(interval);
  }, [search, sector]);

  // Compute Top Movers
  const gainers = [...stocks]
    .sort((a, b) => b.dayChangePercent - a.dayChangePercent)
    .slice(0, 3);

  const losers = [...stocks]
    .sort((a, b) => a.dayChangePercent - b.dayChangePercent)
    .slice(0, 3);

  const featured = [...stocks]
    .sort((a, b) => b.currentPrice - a.currentPrice)
    .slice(0, 1);

  return (
    <div className="container py-4">
      {/* Top Banner */}
      <div className="glass-card mb-4 p-4 p-lg-5" style={{ background: 'linear-gradient(135deg, rgba(21, 30, 48, 0.9) 0%, rgba(10, 14, 23, 0.9) 100%)' }}>
        <div className="row align-items-center">
          <div className="col-lg-8">
            <h1 className="display-5 fw-extrabold mb-2 text-gradient">Real-Time Market Center</h1>
            <p className="text-secondary fs-5 mb-0">
              Analyze asset trends, track historical prices, and execute trades instantly with virtual capital.
            </p>
          </div>
          <div className="col-lg-4 text-lg-end mt-3 mt-lg-0 d-none d-lg-block">
            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 rounded-4 fw-medium">
              ● Market Simulated Active
            </span>
          </div>
        </div>
      </div>

      {/* Top Movers Panel */}
      {!loading && stocks.length > 0 && (
        <div className="row g-4 mb-5">
          {/* Top Gainer */}
          <div className="col-md-6 col-lg-4">
            <div className="glass-card border-success border-opacity-10 h-100">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="text-secondary small fw-bold">TOP GAINER</span>
                <span className="badge bg-success bg-opacity-15 text-success rounded-pill px-2 py-1">
                  <ArrowUpRight size={12} className="me-1" />
                  Bullish
                </span>
              </div>
              {gainers[0] && (
                <div>
                  <h4 className="fw-bold mb-1">{gainers[0].symbol}</h4>
                  <p className="text-secondary small mb-2">{gainers[0].companyName}</p>
                  <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-3 fw-bold">${gainers[0].currentPrice.toFixed(2)}</span>
                    <span className="text-success small fw-bold">+{gainers[0].dayChangePercent.toFixed(2)}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top Loser */}
          <div className="col-md-6 col-lg-4">
            <div className="glass-card border-danger border-opacity-10 h-100">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="text-secondary small fw-bold">TOP LOSER</span>
                <span className="badge bg-danger bg-opacity-15 text-danger rounded-pill px-2 py-1">
                  <ArrowDownRight size={12} className="me-1" />
                  Bearish
                </span>
              </div>
              {losers[0] && (
                <div>
                  <h4 className="fw-bold mb-1">{losers[0].symbol}</h4>
                  <p className="text-secondary small mb-2">{losers[0].companyName}</p>
                  <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-3 fw-bold">${losers[0].currentPrice.toFixed(2)}</span>
                    <span className="text-danger small fw-bold">{losers[0].dayChangePercent.toFixed(2)}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Featured Stock */}
          <div className="col-md-6 col-lg-4 d-md-none d-lg-block">
            <div className="glass-card border-primary border-opacity-10 h-100">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="text-secondary small fw-bold">HIGHEST VALUE</span>
                <span className="badge bg-primary bg-opacity-15 text-primary rounded-pill px-2 py-1">
                  <Award size={12} className="me-1" />
                  Premium
                </span>
              </div>
              {featured[0] && (
                <div>
                  <h4 className="fw-bold mb-1">{featured[0].symbol}</h4>
                  <p className="text-secondary small mb-2">{featured[0].companyName}</p>
                  <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-3 fw-bold">${featured[0].currentPrice.toFixed(2)}</span>
                    <span className={featured[0].dayChange >= 0 ? 'text-success small fw-bold' : 'text-danger small fw-bold'}>
                      {featured[0].dayChange >= 0 ? '+' : ''}{featured[0].dayChangePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Section */}
      <div className="glass-card mb-4 p-3">
        <div className="row g-3 align-items-center">
          <div className="col-md-5 col-lg-6">
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                <Search size={18} />
              </span>
              <input
                type="text"
                className="form-control form-input-premium"
                placeholder="Search stock ticker or company name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          
          <div className="col-md-4 col-lg-4">
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                <SlidersHorizontal size={18} />
              </span>
              <select
                className="form-select form-input-premium"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
              >
                <option value="">All Sectors</option>
                {sectors.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-3 col-lg-2">
            <button
              onClick={() => {
                setSearch('');
                setSector('');
              }}
              className="btn btn-outline-secondary w-100 rounded-4"
              style={{ fontSize: '0.9rem' }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Stocks Display Grid */}
      {loading ? (
        <LoadingSpinner />
      ) : stocks.length === 0 ? (
        <div className="glass-card text-center py-5">
          <p className="text-secondary mb-0 fs-5">No stocks found matching the criteria.</p>
        </div>
      ) : (
        <div>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="fw-bold mb-0">Assets List</h4>
            <span className="text-secondary small">Showing {stocks.length} assets</span>
          </div>
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xl-4 g-4">
            {stocks.map((stock) => (
              <div key={stock.symbol} className="col">
                <StockCard stock={stock} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

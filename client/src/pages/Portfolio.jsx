import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { portfolioAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { Wallet, Briefcase, TrendingUp, DollarSign, Activity } from 'lucide-react';
import { toast } from 'react-toastify';

ChartJS.register(ArcElement, Tooltip, Legend);

const Portfolio = () => {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPortfolio = async () => {
    try {
      const res = await portfolioAPI.get();
      if (res.data.success) {
        setPortfolio(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching portfolio:', error);
      toast.error('Failed to load portfolio details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolio();
    // Poll updates every 10 seconds
    const interval = setInterval(fetchPortfolio, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!portfolio) {
    return (
      <div className="container py-5 text-center">
        <div className="glass-card py-5">
          <h3>Failed to load portfolio</h3>
          <button onClick={fetchPortfolio} className="btn btn-primary rounded-4 mt-3">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const { holdings, cashBalance, totalHoldingsValue, totalPortfolioValue, totalProfitLoss, totalProfitLossPercent } = portfolio;
  const isPositive = totalProfitLoss >= 0;

  // Configuration for Doughnut Chart
  const doughnutData = {
    labels: holdings.length > 0 ? holdings.map(h => h.symbol) : ['Available Cash'],
    datasets: [
      {
        data: holdings.length > 0 ? holdings.map(h => h.currentValue) : [cashBalance],
        backgroundColor: holdings.length > 0
          ? [
            '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899',
            '#06b6d4', '#f97316', '#14b8a6', '#64748b', '#a855f7'
          ].slice(0, holdings.length)
          : ['rgba(255,255,255,0.05)'],
        borderColor: 'rgba(10, 14, 23, 0.8)',
        borderWidth: 2,
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: '#9ca3af',
          font: {
            family: 'Outfit',
            size: 12
          }
        }
      },
      tooltip: {
        backgroundColor: '#1f2937',
        titleColor: '#9ca3af',
        bodyColor: '#ffffff',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label: function (context) {
            const val = context.parsed;
            const total = context.dataset.data.reduce((acc, curr) => acc + curr, 0);
            const percentage = ((val / total) * 100).toFixed(1);
            return `${context.label}: $${val.toLocaleString()} (${percentage}%)`;
          }
        }
      }
    }
  };

  return (
    <div className="container py-4">
      <h2 className="fw-extrabold mb-4 text-gradient">Your Portfolio</h2>

      {/* Stats Grid */}
      <div className="row g-4 mb-4">
        {/* Total portfolio valuation */}
        <div className="col-md-6 col-lg-3">
          <div className="glass-card">
            <span className="text-secondary small d-block mb-1">PORTFOLIO NET WORTH</span>
            <h3 className="fw-bold mb-1">${totalPortfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <span className="text-muted small">Holdings + Cash</span>
          </div>
        </div>

        {/* Total holdings valuation */}
        <div className="col-md-6 col-lg-3">
          <div className="glass-card">
            <span className="text-secondary small d-block mb-1">TOTAL HOLDINGS</span>
            <h3 className="fw-bold mb-1">${totalHoldingsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <span className="text-muted small">Asset Market Value</span>
          </div>
        </div>

        {/* Cash Balance */}
        <div className="col-md-6 col-lg-3">
          <div className="glass-card">
            <span className="text-secondary small d-block mb-1">CASH BALANCE</span>
            <h3 className="fw-bold mb-1">${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
            <span className="text-muted small">Available Virtual Cash</span>
          </div>
        </div>

        {/* Total Profit/Loss */}
        <div className="col-md-6 col-lg-3">
          <div className="glass-card">
            <span className="text-secondary small d-block mb-1">TOTAL RETURN</span>
            <h3 className={`fw-bold mb-1 ${isPositive ? 'text-success' : 'text-danger'}`}>
              {isPositive ? '+' : ''}${totalProfitLoss.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className={`small fw-medium ${isPositive ? 'text-success' : 'text-danger'}`}>
              {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{totalProfitLossPercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Allocation Pie Chart */}
        <div className="col-lg-5">
          <div className="glass-card h-100 d-flex flex-column justify-content-between">
            <h5 className="fw-bold mb-4">Portfolio Allocation</h5>
            <div style={{ height: '260px', position: 'relative' }}>
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
            <div className="text-muted small text-center mt-3">
              Distribution based on current market values of stock assets.
            </div>
          </div>
        </div>

        {/* Asset Table list */}
        <div className="col-lg-7">
          <div className="glass-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Holdings Ledger</h5>
              {holdings.length > 0 && <span className="text-secondary small">{holdings.length} assets owned</span>}
            </div>

            {holdings.length === 0 ? (
              <div className="text-center py-5">
                <p className="text-secondary mb-3">You don't own any stocks yet.</p>
                <Link to="/dashboard" className="btn btn-premium-primary rounded-4">
                  Go to Market
                </Link>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-premium align-middle mb-0" style={{ fontSize: '0.9rem' }}>
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th className="text-end">Qty</th>
                      <th className="text-end">Avg Cost</th>
                      <th className="text-end">Price</th>
                      <th className="text-end">Value</th>
                      <th className="text-end">Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((h) => {
                      const plPositive = h.profitLoss >= 0;
                      return (
                        <tr key={h.symbol}>
                          <td>
                            <Link to={`/stocks/${h.symbol}`} className="text-decoration-none text-light fw-bold">
                              {h.symbol}
                              <span className="text-secondary d-block fw-normal text-truncate small" style={{ maxWidth: '110px' }}>
                                {h.companyName}
                              </span>
                            </Link>
                          </td>
                          <td className="text-end fw-medium">{h.quantity}</td>
                          <td className="text-end">${h.avgBuyPrice.toFixed(2)}</td>
                          <td className="text-end">${h.currentPrice.toFixed(2)}</td>
                          <td className="text-end fw-bold">${h.currentValue.toLocaleString()}</td>
                          <td className={`text-end fw-bold ${plPositive ? 'text-success' : 'text-danger'}`}>
                            {plPositive ? '+' : ''}${h.profitLoss.toFixed(2)}
                            <span className="d-block small font-normal" style={{ fontSize: '0.75rem', fontWeight: '500' }}>
                              {plPositive ? '+' : ''}{h.profitLossPercent.toFixed(2)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Portfolio;

import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { stocksAPI, tradeAPI, portfolioAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PriceChart from '../components/PriceChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { ArrowLeft, TrendingUp, TrendingDown, Wallet, AlertCircle, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { toast } from 'react-toastify';

const StockDetail = () => {
  const { symbol } = useParams();
  const { user, updateUserBalance } = useAuth();
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tradeType, setTradeType] = useState('BUY'); // BUY or SELL
  const [quantity, setQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [userHoldingQuantity, setUserHoldingQuantity] = useState(0);

  // Poll intervals
  const fetchStockDetail = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await stocksAPI.getBySymbol(symbol);
      if (res.data.success) {
        setStock(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching stock detail:', error);
      toast.error(`Failed to fetch information for ${symbol}`);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchUserHolding = async () => {
    try {
      const res = await portfolioAPI.get();
      if (res.data.success) {
        const holding = res.data.data.holdings.find(h => h.symbol === symbol.toUpperCase());
        setUserHoldingQuantity(holding ? holding.quantity : 0);
      }
    } catch (error) {
      console.error('Error fetching holding:', error);
    }
  };

  useEffect(() => {
    fetchStockDetail(true);
    fetchUserHolding();
  }, [symbol]);

  // Polling stock price every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStockDetail(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [symbol]);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!stock) {
    return (
      <div className="container py-5 text-center">
        <div className="glass-card py-5">
          <h3>Stock not found</h3>
          <p className="text-secondary">We couldn't locate the ticker symbol "{symbol}" in our database.</p>
          <Link to="/dashboard" className="btn btn-primary rounded-4 mt-3">
            <ArrowLeft size={16} className="me-2" /> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { currentPrice, dayChange, dayChangePercent, companyName, sector, historicalPrices } = stock;
  const isPositive = dayChange >= 0;

  // Compute live trade details
  const qtyNum = parseFloat(quantity) || 0;
  const totalAmount = parseFloat((qtyNum * currentPrice).toFixed(2));
  const requiresApproval = totalAmount >= 50000;

  const handleTrade = async (e) => {
    e.preventDefault();
    if (qtyNum <= 0) {
      return toast.error('Please enter a valid quantity greater than zero.');
    }

    if (tradeType === 'BUY' && user.balance < totalAmount) {
      return toast.error(`Insufficient balance. Required: $${totalAmount.toLocaleString()}, Available: $${user.balance.toLocaleString()}`);
    }

    if (tradeType === 'SELL' && userHoldingQuantity < qtyNum) {
      return toast.error(`Insufficient holdings. You own ${userHoldingQuantity} shares of ${symbol}, but attempted to sell ${qtyNum}.`);
    }

    setSubmitting(true);
    try {
      let res;
      if (tradeType === 'BUY') {
        res = await tradeAPI.buy(symbol, qtyNum);
      } else {
        res = await tradeAPI.sell(symbol, qtyNum);
      }

      if (res.data.success) {
        toast.success(res.data.message);
        // Sync user balance in context
        updateUserBalance(res.data.portfolio.cashBalance);
        setQuantity('');
        // Update user holdings locally
        fetchUserHolding();
      }
    } catch (error) {
      console.error("Trade error:", error);
      console.log("Status:", error.response?.status);
      console.log("Response:", error.response?.data);
      toast.error(error.response?.data?.message || "Transaction failed.");

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4">
      {/* Back button and Basic Header */}
      <div className="d-flex align-items-center justify-content-between mb-4">
        <Link to="/dashboard" className="text-secondary text-decoration-none d-flex align-items-center">
          <ArrowLeft size={16} className="me-2" /> Back to Market
        </Link>
        <span className="badge bg-dark border border-secondary border-opacity-10 text-secondary px-3 py-2 rounded-pill">
          Sector: {sector}
        </span>
      </div>

      <div className="row g-4">
        {/* Main Chart Area */}
        <div className="col-lg-8">
          <div className="glass-card mb-4">
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-4">
              <div>
                <h1 className="fw-extrabold mb-1">{symbol}</h1>
                <p className="text-secondary mb-0 fs-5">{companyName}</p>
              </div>
              <div className="text-lg-end">
                <h2 className="fw-extrabold mb-1">
                  ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h2>
                <div className={`d-flex align-items-center fw-medium ${isPositive ? 'text-success' : 'text-danger'}`}>
                  {isPositive ? <TrendingUp size={16} className="me-1" /> : <TrendingDown size={16} className="me-1" />}
                  <span>{isPositive ? '+' : ''}{dayChange.toFixed(2)} ({isPositive ? '+' : ''}{dayChangePercent.toFixed(2)}%)</span>
                </div>
              </div>
            </div>

            {/* Historical price chart */}
            <div className="mb-2">
              <PriceChart historicalPrices={historicalPrices} symbol={symbol} />
            </div>

            <div className="text-muted small text-center mt-3">
              Historical chart displaying closing price trends for the last 30 calendar days.
            </div>
          </div>

          {/* Asset Statistics Grid */}
          <div className="glass-card">
            <h5 className="fw-bold mb-4">Asset Statistics</h5>
            <div className="row g-3">
              <div className="col-6 col-md-3">
                <div className="p-3 bg-dark bg-opacity-30 border border-secondary border-opacity-10 rounded-4">
                  <span className="text-secondary small d-block mb-1">PREV CLOSE</span>
                  <span className="fw-bold">
                    ${(historicalPrices.length > 1 ? historicalPrices[historicalPrices.length - 2].price : currentPrice).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="col-6 col-md-3">
                <div className="p-3 bg-dark bg-opacity-30 border border-secondary border-opacity-10 rounded-4">
                  <span className="text-secondary small d-block mb-1">OPEN PRICE</span>
                  <span className="fw-bold">${(currentPrice * 0.992).toFixed(2)}</span>
                </div>
              </div>
              <div className="col-6 col-md-3">
                <div className="p-3 bg-dark bg-opacity-30 border border-secondary border-opacity-10 rounded-4">
                  <span className="text-secondary small d-block mb-1">DAY RANGE</span>
                  <span className="fw-bold">
                    ${(currentPrice * 0.985).toFixed(2)} - ${(currentPrice * 1.015).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="col-6 col-md-3">
                <div className="p-3 bg-dark bg-opacity-30 border border-secondary border-opacity-10 rounded-4">
                  <span className="text-secondary small d-block mb-1">VOLUME</span>
                  <span className="fw-bold">14.2M</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trade Executions Side Card */}
        <div className="col-lg-4">
          <div className="glass-card sticky-lg-top" style={{ top: '90px', zIndex: '10' }}>
            <h4 className="fw-bold mb-4 text-center">Execute Trade</h4>

            {/* Tab Selector */}
            <div className="d-flex mb-4 bg-dark bg-opacity-50 p-1 rounded-4 border border-secondary border-opacity-10">
              <button
                onClick={() => { setTradeType('BUY'); setQuantity(''); }}
                className={`btn w-100 py-2 rounded-4 fw-bold text-center ${tradeType === 'BUY' ? 'btn-premium-success' : 'btn-link text-secondary text-decoration-none'}`}
                style={{ transition: 'var(--transition-smooth)' }}
              >
                BUY
              </button>
              <button
                onClick={() => { setTradeType('SELL'); setQuantity(''); }}
                className={`btn w-100 py-2 rounded-4 fw-bold text-center ${tradeType === 'SELL' ? 'btn-premium-danger' : 'btn-link text-secondary text-decoration-none'}`}
                style={{ transition: 'var(--transition-smooth)' }}
              >
                SELL
              </button>
            </div>

            {/* Holdings summary */}
            <div className="d-flex justify-content-between text-secondary small mb-4 px-2">
              <span>Your Holdings:</span>
              <span className="text-light fw-bold">{userHoldingQuantity} shares</span>
            </div>

            <form onSubmit={handleTrade}>
              <div className="mb-4">
                <label className="form-label text-secondary small fw-medium">SHARES QUANTITY</label>
                <div className="input-group">
                  <input
                    type="number"
                    step="any"
                    className="form-control form-input-premium text-center fs-4 fw-bold"
                    placeholder="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              {/* Trade Costs breakdown */}
              <div className="bg-dark bg-opacity-40 p-3 rounded-4 border border-secondary border-opacity-10 mb-4">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-secondary small">Current Price:</span>
                  <span className="fw-bold">${currentPrice.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between border-top border-secondary border-opacity-10 pt-2 mb-2">
                  <span className="text-secondary small fw-bold">Total {tradeType === 'BUY' ? 'Cost' : 'Credit'}:</span>
                  <span className="fw-bold text-gradient-success fs-5">${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>

                {tradeType === 'BUY' && (
                  <div className="d-flex justify-content-between text-secondary small border-top border-secondary border-opacity-10 pt-2">
                    <span>Remaining Balance:</span>
                    <span className={user.balance >= totalAmount ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                      ${(user.balance - totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>

              {/* Escrow Warn */}
              {requiresApproval && (
                <div className="alert alert-warning border-warning border-opacity-15 bg-warning bg-opacity-5 rounded-4 d-flex align-items-start gap-2 mb-4 p-3" style={{ fontSize: '0.85rem' }}>
                  <AlertCircle size={18} className="text-warning flex-shrink-0 mt-1" />
                  <div>
                    <strong className="text-warning d-block">Admin Review Required</strong>
                    Orders of $50,000 or more go into escrow. Capital or shares will be locked pending administrator review.
                  </div>
                </div>
              )}

              <button
                type="submit"
                className={`btn w-100 py-3 d-flex align-items-center justify-content-center ${tradeType === 'BUY' ? 'btn-premium-success' : 'btn-premium-danger'}`}
                disabled={submitting || (tradeType === 'BUY' && user.balance < totalAmount) || (tradeType === 'SELL' && userHoldingQuantity < qtyNum)}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Executing Order...
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} className="me-2" />
                    Submit {tradeType === 'BUY' ? 'Buy' : 'Sell'} Order
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockDetail;

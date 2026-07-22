import React, { useState, useEffect } from 'react';
import { transactionsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { Filter, Calendar, TrendingUp, TrendingDown, ArrowLeftRight } from 'lucide-react';
import { toast } from 'react-toastify';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchTransactions = async () => {
    try {
      const res = await transactionsAPI.getUserHistory();
      if (res.data.success) {
        setTransactions(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to load transaction history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  // Filter transactions
  const filteredTransactions = transactions.filter(t => {
    const typeMatch = filterType === 'ALL' || t.type === filterType;
    const statusMatch = filterStatus === 'ALL' || t.status === filterStatus;
    return typeMatch && statusMatch;
  });

  // Paginate transactions
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  return (
    <div className="container py-4">
      <h2 className="fw-extrabold mb-4 text-gradient">Transaction History</h2>

      {/* Filters Bar */}
      <div className="glass-card mb-4 p-3">
        <div className="row g-3 align-items-center">
          <div className="col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                <ArrowLeftRight size={18} />
              </span>
              <select
                className="form-select form-input-premium"
                value={filterType}
                onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
              >
                <option value="ALL">All Types</option>
                <option value="BUY">BUY Orders</option>
                <option value="SELL">SELL Orders</option>
              </select>
            </div>
          </div>

          <div className="col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                <Filter size={18} />
              </span>
              <select
                className="form-select form-input-premium"
                value={filterStatus}
                onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">APPROVED</option>
                <option value="PENDING">PENDING (Escrow)</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          </div>

          <div className="col-md-2">
            <button
              onClick={() => {
                setFilterType('ALL');
                setFilterStatus('ALL');
                setCurrentPage(1);
              }}
              className="btn btn-outline-secondary w-100 rounded-4"
              style={{ fontSize: '0.9rem' }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="glass-card">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-5">
            <p className="text-secondary mb-0 fs-5">No transactions found matching your criteria.</p>
          </div>
        ) : (
          <div>
            <div className="table-responsive">
              <table className="table table-premium align-middle mb-0" style={{ fontSize: '0.9rem' }}>
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Asset</th>
                    <th>Type</th>
                    <th className="text-end">Quantity</th>
                    <th className="text-end">Price / Unit</th>
                    <th className="text-end">Total Amount</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((t) => {
                    const isBuy = t.type === 'BUY';
                    const formattedDate = new Date(t.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    });

                    return (
                      <tr key={t._id}>
                        <td className="text-secondary">{formattedDate}</td>
                        <td className="fw-bold">{t.stock ? t.stock.symbol : 'UNKNOWN'}</td>
                        <td>
                          <span className={`badge badge-custom ${isBuy ? 'badge-buy' : 'badge-sell'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="text-end fw-medium">{t.quantity}</td>
                        <td className="text-end">${t.pricePerUnit.toFixed(2)}</td>
                        <td className="text-end fw-bold">${t.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        <td className="text-center">
                          <span className={`badge badge-custom ${t.status === 'APPROVED' ? 'badge-approved' :
                              t.status === 'PENDING' ? 'badge-pending' : 'badge-rejected'
                            }`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top border-secondary border-opacity-10">
                <span className="text-secondary small">
                  Showing {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredTransactions.length)} of {filteredTransactions.length} items
                </span>

                <nav aria-label="Transaction pagination">
                  <ul className="pagination mb-0 gap-1">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button
                        className="btn btn-outline-secondary btn-sm rounded-3"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        Prev
                      </button>
                    </li>

                    {[...Array(totalPages)].map((_, i) => (
                      <li key={i} className={`page-item`}>
                        <button
                          className={`btn btn-sm rounded-3 px-3 ${currentPage === i + 1 ? 'btn-primary' : 'btn-outline-secondary'}`}
                          onClick={() => handlePageChange(i + 1)}
                        >
                          {i + 1}
                        </button>
                      </li>
                    ))}

                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button
                        className="btn btn-outline-secondary btn-sm rounded-3"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Transactions;

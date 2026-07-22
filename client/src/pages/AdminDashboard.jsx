import React, { useState, useEffect } from 'react';
import { adminAPI, stocksAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Users,
  FileText,
  Check,
  X,
  Shield,
  ToggleLeft,
  ToggleRight,
  Plus,
  Edit2,
  Trash2,
  Sliders,
  DollarSign,
  ListCollapse,
  Activity   // ✅ ADD THIS LINE
} from 'lucide-react';
import { toast } from 'react-toastify';

const AdminDashboard = () => {
  const { user: currentAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('transactions'); // transactions, users, stocks

  // Data lists
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Stock CRUD form states
  const [showStockModal, setShowStockModal] = useState(false);
  const [editingStock, setEditingStock] = useState(null); // null if creating
  const [formSymbol, setFormSymbol] = useState('');
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formSector, setFormSector] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch Dashboard data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [txRes, usersRes, stocksRes] = await Promise.all([
        adminAPI.getTransactions(),
        adminAPI.getUsers(),
        stocksAPI.getAll()
      ]);

      if (txRes.data.success) setTransactions(txRes.data.data);
      if (usersRes.data.success) setUsers(usersRes.data.data);
      if (stocksRes.data.success) setStocks(stocksRes.data.data);
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast.error('Failed to load administrative console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle Transaction Approvals/Rejections
  const handleTransactionStatus = async (id, status) => {
    if (!window.confirm(`Are you sure you want to set status to ${status}?`)) return;

    try {
      const res = await adminAPI.updateTransactionStatus(id, status);
      if (res.data.success) {
        toast.success(`Order successfully ${status.toLowerCase()}`);
        fetchData(); // reload
      }
    } catch (error) {
      console.error('Error updating transaction:', error);
      toast.error(error.response?.data?.message || 'Failed to update transaction status.');
    }
  };

  // Handle User Deactivation/Activation
  const handleUserToggle = async (id, name, isActive) => {
    if (!window.confirm(`Are you sure you want to ${isActive ? 'deactivate' : 'activate'} user: ${name}?`)) return;

    try {
      const res = await adminAPI.toggleUserStatus(id);
      if (res.data.success) {
        toast.success(res.data.message);
        fetchData();
      }
    } catch (error) {
      console.error('Error toggling user:', error);
      toast.error(error.response?.data?.message || 'Failed to toggle user account status.');
    }
  };

  // Open modal for Stock CRUD
  const openStockModal = (stock = null) => {
    if (stock) {
      setEditingStock(stock);
      setFormSymbol(stock.symbol);
      setFormName(stock.companyName);
      setFormPrice(stock.currentPrice.toString());
      setFormSector(stock.sector);
    } else {
      setEditingStock(null);
      setFormSymbol('');
      setFormName('');
      setFormPrice('');
      setFormSector('Technology');
    }
    setShowStockModal(true);
  };

  // Handle Stock creation/update
  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!formSymbol || !formName || !formPrice || !formSector) {
      return toast.error('All stock fields are required');
    }

    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      return toast.error('Please enter a valid price greater than zero.');
    }

    setActionLoading(true);
    try {
      let res;
      if (editingStock) {
        res = await stocksAPI.update(editingStock._id, {
          symbol: formSymbol,
          companyName: formName,
          currentPrice: priceNum,
          sector: formSector
        });
      } else {
        res = await stocksAPI.create({
          symbol: formSymbol,
          companyName: formName,
          currentPrice: priceNum,
          sector: formSector
        });
      }

      if (res.data.success) {
        toast.success(editingStock ? 'Stock updated successfully.' : 'Stock listed successfully.');
        setShowStockModal(false);
        fetchData();
      }
    } catch (error) {
      console.error('Stock write error:', error);
      toast.error(error.response?.data?.message || 'Failed to save stock.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Stock Deletion
  const handleStockDelete = async (id, symbol) => {
    if (!window.confirm(`CAUTION: Are you sure you want to permanently delete stock ticker ${symbol}? This will delist the stock.`)) return;

    try {
      const res = await stocksAPI.delete(id);
      if (res.data.success) {
        toast.success(`Stock ${symbol} delisted successfully.`);
        fetchData();
      }
    } catch (error) {
      console.error('Delisting error:', error);
      toast.error(error.response?.data?.message || 'Failed to delist stock.');
    }
  };

  // Summary Metrics
  const totalUsers = users.length;
  const totalTx = transactions.length;
  const pendingTx = transactions.filter(t => t.status === 'PENDING').length;
  const totalStocks = stocks.length;

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-2 mb-4">
        <Shield className="text-purple" size={32} />
        <h2 className="fw-extrabold mb-0" style={{ color: 'var(--accent-purple)' }}>Admin Command Console</h2>
      </div>

      {/* Summary Cards */}
      <div className="row g-4 mb-5">
        <div className="col-md-6 col-lg-3">
          <div className="glass-card" style={{ borderLeft: '3px solid var(--accent-purple)' }}>
            <span className="text-secondary small d-block mb-1">TOTAL USERS</span>
            <div className="d-flex align-items-center justify-content-between">
              <h3 className="fw-bold mb-0">{totalUsers}</h3>
              <Users size={20} className="text-muted" />
            </div>
          </div>
        </div>

        <div className="col-md-6 col-lg-3">
          <div className="glass-card" style={{ borderLeft: '3px solid var(--accent-success)' }}>
            <span className="text-secondary small d-block mb-1">TOTAL LISTINGS</span>
            <div className="d-flex align-items-center justify-content-between">
              <h3 className="fw-bold mb-0">{totalStocks}</h3>
              <Sliders size={20} className="text-muted" />
            </div>
          </div>
        </div>

        <div className="col-md-6 col-lg-3">
          <div className="glass-card" style={{ borderLeft: '3px solid var(--accent-warning)' }}>
            <span className="text-secondary small d-block mb-1">PENDING ORDERS</span>
            <div className="d-flex align-items-center justify-content-between">
              <h3 className="fw-bold mb-0 text-warning">{pendingTx}</h3>
              <FileText size={20} className="text-warning" />
            </div>
          </div>
        </div>

        <div className="col-md-6 col-lg-3">
          <div className="glass-card" style={{ borderLeft: '3px solid var(--accent-primary)' }}>
            <span className="text-secondary small d-block mb-1">COMPLETED TRADES</span>
            <div className="d-flex align-items-center justify-content-between">
              <h3 className="fw-bold mb-0">{totalTx - pendingTx}</h3>
              <Activity size={20} className="text-muted" />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <ul className="nav nav-tabs nav-tabs-premium mb-4 gap-2">
        <li className="nav-item">
          <button
            onClick={() => setActiveTab('transactions')}
            className={`nav-link admin-tab ${activeTab === 'transactions' ? 'active' : ''}`}
          >
            Approve Transactions {pendingTx > 0 && <span className="badge bg-warning ms-1 text-dark">{pendingTx}</span>}
          </button>
        </li>
        <li className="nav-item">
          <button
            onClick={() => setActiveTab('users')}
            className={`nav-link admin-tab ${activeTab === 'users' ? 'active' : ''}`}
          >
            Manage Users
          </button>
        </li>
        <li className="nav-item">
          <button
            onClick={() => setActiveTab('stocks')}
            className={`nav-link admin-tab ${activeTab === 'stocks' ? 'active' : ''}`}
          >
            Manage Stocks
          </button>
        </li>
      </ul>

      {/* Tab Contents */}
      {activeTab === 'transactions' && (
        <div className="glass-card">
          <h5 className="fw-bold mb-4">Pending Transaction Approvals</h5>
          {transactions.filter(t => t.status === 'PENDING').length === 0 ? (
            <p className="text-secondary mb-4 text-center py-4">No pending transactions require review.</p>
          ) : (
            <div className="table-responsive mb-4">
              <table className="table table-premium align-middle mb-0">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Asset</th>
                    <th>Type</th>
                    <th className="text-end">Qty</th>
                    <th className="text-end">Cost/Unit</th>
                    <th className="text-end">Total Amount</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions
                    .filter((t) => t.status === 'PENDING')
                    .map((t) => (
                      <tr key={t._id}>
                        <td>
                          <div className="fw-bold">{t.user?.name}</div>
                          <span className="text-secondary small">{t.user?.email}</span>
                        </td>
                        <td className="fw-bold">{t.stock?.symbol}</td>
                        <td>
                          <span className={`badge badge-custom ${t.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="text-end fw-medium">{t.quantity}</td>
                        <td className="text-end">${t.pricePerUnit.toFixed(2)}</td>
                        <td className="text-end fw-bold text-gradient-success">${t.totalAmount.toLocaleString()}</td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-2">
                            <button
                              onClick={() => handleTransactionStatus(t._id, 'APPROVED')}
                              className="btn btn-success btn-sm rounded-3 d-inline-flex align-items-center"
                            >
                              <Check size={14} className="me-1" /> Approve
                            </button>
                            <button
                              onClick={() => handleTransactionStatus(t._id, 'REJECTED')}
                              className="btn btn-danger btn-sm rounded-3 d-inline-flex align-items-center"
                            >
                              <X size={14} className="me-1" /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Historical transactions */}
          <h5 className="fw-bold border-top border-secondary border-opacity-10 pt-4 mt-2 mb-3">Completed Transactions Log</h5>
          {transactions.filter(t => t.status !== 'PENDING').length === 0 ? (
            <p className="text-secondary text-center py-3 mb-0">No historical transactions available.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-premium align-middle mb-0" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>User</th>
                    <th>Asset</th>
                    <th>Type</th>
                    <th className="text-end">Qty</th>
                    <th className="text-end">Amount</th>
                    <th className="text-center">Final Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions
                    .filter((t) => t.status !== 'PENDING')
                    .slice(0, 10)
                    .map((t) => (
                      <tr key={t._id}>
                        <td className="text-secondary">{new Date(t.timestamp).toLocaleString()}</td>
                        <td>{t.user?.name || 'Deleted User'}</td>
                        <td className="fw-bold">{t.stock?.symbol || 'UNKNOWN'}</td>
                        <td>
                          <span className={`badge badge-custom ${t.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="text-end">{t.quantity}</td>
                        <td className="text-end fw-medium">${t.totalAmount.toLocaleString()}</td>
                        <td className="text-center">
                          <span className={`badge badge-custom ${t.status === 'APPROVED' ? 'badge-approved' : 'badge-rejected'}`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* User settings tab */}
      {activeTab === 'users' && (
        <div className="glass-card">
          <h5 className="fw-bold mb-4">User Accounts Ledger</h5>
          <div className="table-responsive">
            <table className="table table-premium align-middle mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="text-end">Virtual Balance</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isAdmin = u.role === 'ADMIN';
                  const isCurrentAdmin = u._id === currentAdmin.id;

                  return (
                    <tr key={u._id}>
                      <td className="fw-bold">{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge badge-custom ${isAdmin ? 'bg-purple bg-opacity-15 text-purple' : 'bg-secondary bg-opacity-15 text-secondary'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="text-end fw-bold text-success">${u.balance.toLocaleString()}</td>
                      <td className="text-center">
                        <span className={`badge badge-custom ${u.isActive ? 'badge-approved' : 'badge-rejected'}`}>
                          {u.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          onClick={() => handleUserToggle(u._id, u.name, u.isActive)}
                          className={`btn btn-sm rounded-3 d-inline-flex align-items-center ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          disabled={isCurrentAdmin} // Prevent deactivating self
                        >
                          {u.isActive ? (
                            <>
                              <ToggleLeft size={16} className="me-1" /> Deactivate
                            </>
                          ) : (
                            <>
                              <ToggleRight size={16} className="me-1" /> Activate
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock catalog tab */}
      {activeTab === 'stocks' && (
        <div className="glass-card">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h5 className="fw-bold mb-0">Listed Assets Catalog</h5>
            <button onClick={() => openStockModal(null)} className="btn btn-premium-success btn-sm d-flex align-items-center rounded-3">
              <Plus size={16} className="me-1" /> List New Stock
            </button>
          </div>

          <div className="table-responsive">
            <table className="table table-premium align-middle mb-0">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Company Name</th>
                  <th>Sector</th>
                  <th className="text-end">Price</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((s) => (
                  <tr key={s._id}>
                    <td className="fw-bold text-primary">{s.symbol}</td>
                    <td>{s.companyName}</td>
                    <td>{s.sector}</td>
                    <td className="text-end fw-bold">${s.currentPrice.toFixed(2)}</td>
                    <td className="text-center">
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          onClick={() => openStockModal(s)}
                          className="btn btn-outline-primary btn-sm rounded-3 d-inline-flex align-items-center"
                        >
                          <Edit2 size={14} className="me-1" /> Edit
                        </button>
                        <button
                          onClick={() => handleStockDelete(s._id, s.symbol)}
                          className="btn btn-outline-danger btn-sm rounded-3 d-inline-flex align-items-center"
                        >
                          <Trash2 size={14} className="me-1" /> Delist
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Create/Edit Glass Modal */}
      {showStockModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content modal-content-glass">
              <div className="modal-header modal-header-glass">
                <h5 className="modal-title fw-bold text-gradient">
                  {editingStock ? `Edit Stock Symbol: ${editingStock.symbol}` : 'List New Stock Asset'}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowStockModal(false)} aria-label="Close"></button>
              </div>
              <form onSubmit={handleStockSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-medium">TICKER SYMBOL</label>
                    <input
                      type="text"
                      className="form-control form-input-premium"
                      placeholder="e.g. AAPL"
                      value={formSymbol}
                      onChange={(e) => setFormSymbol(e.target.value.toUpperCase())}
                      required
                      disabled={editingStock !== null || actionLoading}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-medium">COMPANY NAME</label>
                    <input
                      type="text"
                      className="form-control form-input-premium"
                      placeholder="e.g. Apple Inc."
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-medium">INITIAL CURRENT PRICE ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control form-input-premium"
                      placeholder="e.g. 150.00"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      required
                      disabled={actionLoading}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-medium">SECTOR</label>
                    <select
                      className="form-select form-input-premium"
                      value={formSector}
                      onChange={(e) => setFormSector(e.target.value)}
                      disabled={actionLoading}
                    >
                      <option value="Technology">Technology</option>
                      <option value="Consumer Cyclical">Consumer Cyclical</option>
                      <option value="Communication Services">Communication Services</option>
                      <option value="Financial Services">Financial Services</option>
                      <option value="Consumer Defensive">Consumer Defensive</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                </div>

                <div className="modal-footer modal-footer-glass">
                  <button type="button" className="btn btn-outline-secondary rounded-4 px-4" onClick={() => setShowStockModal(false)} disabled={actionLoading}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-premium-success rounded-4 px-4" disabled={actionLoading}>
                    {actionLoading ? 'Saving...' : 'Save Stock'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

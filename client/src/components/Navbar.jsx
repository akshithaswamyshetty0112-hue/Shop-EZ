import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, Wallet, History, ShieldAlert, LogOut, User } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-custom sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center fw-bold fs-4" to={user ? "/dashboard" : "/login"}>
          <TrendingUp className="text-primary me-2" size={28} />
          <span className="text-gradient">StockTradeX</span>
        </Link>
        
        <button 
          className="navbar-toggler" 
          type="button" 
          data-bs-toggle="collapse" 
          data-bs-target="#navbarNav" 
          aria-controls="navbarNav" 
          aria-expanded="false" 
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 mt-2 mt-lg-0">
            {user && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link-custom d-flex align-items-center me-2" to="/dashboard">
                    <TrendingUp size={16} className="me-1" />
                    Market
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link-custom d-flex align-items-center me-2" to="/portfolio">
                    <Wallet size={16} className="me-1" />
                    Portfolio
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link-custom d-flex align-items-center me-2" to="/transactions">
                    <History size={16} className="me-1" />
                    Transactions
                  </NavLink>
                </li>
                {user.role === 'ADMIN' && (
                  <li className="nav-item">
                    <NavLink className="nav-link-custom admin-link d-flex align-items-center" to="/admin">
                      <ShieldAlert size={16} className="me-1" />
                      Admin Panel
                    </NavLink>
                  </li>
                )}
              </>
            )}
          </ul>

          <div className="d-flex align-items-center mt-3 mt-lg-0">
            {user ? (
              <div className="d-flex align-items-center flex-wrap gap-3">
                <div className="d-flex align-items-center bg-dark bg-opacity-50 border border-secondary border-opacity-25 px-3 py-2 rounded-4">
                  <Wallet size={16} className="text-success me-2" />
                  <span className="text-secondary small me-1">Balance:</span>
                  <span className="text-success fw-bold">${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="d-flex align-items-center text-light me-2">
                  <User size={16} className="text-primary me-2" />
                  <span className="fw-medium text-truncate" style={{ maxWidth: '120px' }}>{user.name}</span>
                </div>
                <button 
                  onClick={handleLogout} 
                  className="btn btn-outline-danger d-flex align-items-center px-3 py-2 rounded-4 border-opacity-50"
                  style={{ fontSize: '0.9rem' }}
                >
                  <LogOut size={16} className="me-2" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="d-flex gap-2 w-100">
                <Link to="/login" className="btn btn-outline-light px-4 py-2 rounded-4 w-100 w-lg-auto" style={{ fontSize: '0.9rem' }}>
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-premium-primary px-4 py-2 rounded-4 w-100 w-lg-auto" style={{ fontSize: '0.9rem' }}>
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

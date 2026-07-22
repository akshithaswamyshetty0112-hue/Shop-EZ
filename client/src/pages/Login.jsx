import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { LogIn, Mail, Lock } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // If user is already logged in, redirect them
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Check if redirected because token expired
  useEffect(() => {
    if (location.search.includes('expired=true')) {
      toast.warning('Session expired. Please sign in again.');
      // Clear query param
      navigate('/login', { replace: true });
    }
  }, [location, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return toast.error('Please enter both email and password');
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      toast.success('Signed in successfully!');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="container d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
      <div className="w-100" style={{ maxWidth: '450px' }}>
        <div className="glass-card text-center p-5">
          <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 p-3 rounded-circle mb-4">
            <LogIn className="text-primary" size={32} />
          </div>
          
          <h2 className="fw-bold mb-2">Welcome Back</h2>
          <p className="text-secondary small mb-4">Sign in to your StockTradeX account</p>

          <form onSubmit={handleSubmit} className="text-start">
            <div className="mb-3">
              <label className="form-label text-secondary small fw-medium">EMAIL ADDRESS</label>
              <div className="input-group">
                <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  className="form-control form-input-premium"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label text-secondary small fw-medium">PASSWORD</label>
              <div className="input-group">
                <span className="input-group-text bg-dark border-secondary border-opacity-25 text-secondary">
                  <Lock size={18} />
                </span>
                <input
                  type="password"
                  className="form-control form-input-premium"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-premium-primary w-100 py-3 d-flex align-items-center justify-content-center"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <p className="text-secondary small mb-0">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary text-decoration-none fw-medium">
                Create one now
              </Link>
            </p>
          </div>
        </div>
        
        {/* Helper Credentials Box */}
        <div className="glass-card mt-3 p-3 text-start bg-secondary bg-opacity-20 border-opacity-50">
          <h6 className="text-secondary small fw-bold mb-2">SEEDED TEST CREDENTIALS:</h6>
          <div className="row g-2 small">
            <div className="col-12 border-bottom border-secondary border-opacity-10 pb-2">
              <span className="text-primary fw-medium">Admin:</span> admin@stocktradex.com / <code className="text-light">admin123</code>
            </div>
            <div className="col-12 pt-1">
              <span className="text-success fw-medium">User 1:</span> user1@stocktradex.com / <code className="text-light">user123</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

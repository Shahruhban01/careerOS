import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [debugToken, setDebugToken] = useState('');

  const { forgotPasswordUser, isLoading } = useAuthStore();
  const { addToast } = useToast();

  const handleRecover = async (e) => {
    e.preventDefault();
    if (!email) return;

    try {
      const result = await forgotPasswordUser(email);
      setSent(true);
      addToast('Reset instructions sent to your email!', 'success');
      if (result.resetToken) {
        setDebugToken(result.resetToken);
      }
    } catch (error) {
      addToast(error.response?.data?.message || 'Verification email lookup failed.', 'error');
    }
  };

  return (
    <div className="card glass-card auth-card text-center">
      <div className="mb-4">
        <i className="bi bi-shield-lock-fill fs-1 text-gradient"></i>
        <h2 className="mt-2 fw-bold text-gradient">Reset Password</h2>
        <p className="text-color-secondary small">Enter your email address to recover your account credentials</p>
      </div>

      {!sent ? (
        <form onSubmit={handleRecover}>
          <div className="mb-4 text-start">
            <label htmlFor="email" className="form-label text-color-secondary">Email Address</label>
            <input
              type="email"
              className="form-control form-glass"
              id="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <button type="submit" className="btn btn-premium w-100 d-flex align-items-center justify-content-center gap-2" disabled={isLoading}>
            {isLoading ? (
              <span className="spinner-border spinner-border-sm" role="status"></span>
            ) : (
              <>
                <span>Send Reset Link</span>
                <i className="bi bi-send-fill"></i>
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="text-center">
          <div className="alert alert-success glass-panel border-theme text-color-primary py-3 mb-4" style={{ background: 'rgba(16, 185, 129, 0.1)' }}>
            <i className="bi bi-envelope-check-fill text-success fs-3 d-block mb-2"></i>
            <span>Check your inbox for password reset instructions.</span>
          </div>

          {debugToken && (
            <div className="mt-2 p-3 rounded glass-panel border-theme text-center text-color-secondary mb-4" style={{ fontSize: '0.85rem' }}>
              <span className="badge me-2" style={{ backgroundColor: 'var(--accent-color)' }}>Dev Mode Link</span>
              <Link to={`/reset-password/${debugToken}`} className="d-block mt-2 text-gradient fw-semibold text-break text-decoration-none">
                Click here to reset (Dev Link)
              </Link>
            </div>
          )}
        </div>
      )}

      <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.9rem' }}>
        Remembered credentials? <Link to="/login" className="text-gradient fw-semibold text-decoration-none">Sign In</Link>
      </p>
    </div>
  );
};

export default ForgotPassword;

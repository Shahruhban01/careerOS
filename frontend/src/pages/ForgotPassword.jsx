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
    <div className="card auth-card shadow-sm border border-theme">
      {/* Header */}
      <div className="mb-4 text-center">
        <div 
          className="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary text-white mb-2" 
          style={{ width: '44px', height: '44px' }}
        >
          <i className="bi bi-shield-lock fs-4"></i>
        </div>
        <h2 className="h4 fw-bold text-color-primary mt-2">Reset Password</h2>
        <p className="text-color-secondary small mb-0">Enter your email address to recover your account credentials</p>
      </div>

      {!sent ? (
        <form onSubmit={handleRecover}>
          <div className="mb-4 text-start">
            <label htmlFor="email" className="form-label text-color-secondary small fw-medium">Email Address</label>
            <input
              type="email"
              className="form-control form-glass w-100"
              id="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={isLoading}>
            {isLoading ? (
              <span className="spinner-border spinner-border-sm" role="status"></span>
            ) : (
              <>
                <span>Send Reset Link</span>
                <i className="bi bi-send fs-5"></i>
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="text-center">
          <div className="alert alert-success border-0 text-color-primary py-3 mb-4 bg-success-subtle text-start">
            <div className="d-flex gap-2 align-items-center mb-1">
              <i className="bi bi-check-circle-fill text-success fs-5"></i>
              <strong className="text-success small">Instructions Sent</strong>
            </div>
            <span className="small text-color-secondary">Check your email inbox for password reset instructions.</span>
          </div>

          {debugToken && (
            <div className="mt-2 p-3 rounded border border-theme text-center bg-body-secondary mb-4 text-color-secondary" style={{ fontSize: '0.8rem' }}>
              <span className="badge bg-primary-subtle text-primary me-2">Dev Mode Link</span>
              <Link to={`/reset-password/${debugToken}`} className="d-block mt-2 text-primary fw-semibold text-break text-decoration-none">
                Click here to reset (Dev Link)
              </Link>
            </div>
          )}
        </div>
      )}

      <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.85rem' }}>
        Remembered credentials? <Link to="/login" className="text-primary fw-semibold text-decoration-none">Sign In</Link>
      </p>
    </div>
  );
};

export default ForgotPassword;

import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';

const ResetPassword = () => {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { resetPasswordUser, isLoading } = useAuthStore();
  const { addToast } = useToast();

  const handleReset = async (e) => {
    e.preventDefault();
    if (!password) return;
    if (password.length < 6) {
      addToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      addToast('Passwords do not match.', 'error');
      return;
    }

    try {
      await resetPasswordUser(token, password);
      addToast('Password reset successfully! Logged in.', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Token is invalid or has expired.', 'error');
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
          <i className="bi bi-shield-check fs-4"></i>
        </div>
        <h2 className="h4 fw-bold text-color-primary mt-2">New Password</h2>
        <p className="text-color-secondary small mb-0">Set a new strong password for your account security</p>
      </div>

      <form onSubmit={handleReset}>
        <div className="mb-3 text-start">
          <label htmlFor="password" className="form-label text-color-secondary small fw-medium">New Password</label>
          <input
            type="password"
            className="form-control form-glass w-100"
            id="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>
        <div className="mb-4 text-start">
          <label htmlFor="confirmPassword" className="form-label text-color-secondary small fw-medium">Confirm New Password</label>
          <input
            type="password"
            className="form-control form-glass w-100"
            id="confirmPassword"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        <button type="submit" className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={isLoading}>
          {isLoading ? (
            <span className="spinner-border spinner-border-sm" role="status"></span>
          ) : (
            <>
              <span>Save New Password</span>
              <i className="bi bi-check-circle fs-5"></i>
            </>
          )}
        </button>

        <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.85rem' }}>
          Back to <Link to="/login" className="text-primary fw-semibold text-decoration-none">Sign In</Link>
        </p>
      </form>
    </div>
  );
};

export default ResetPassword;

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
    <div className="card glass-card auth-card text-center">
      <div className="mb-4">
        <i className="bi bi-shield-check fs-1 text-gradient"></i>
        <h2 className="mt-2 fw-bold text-gradient">New Password</h2>
        <p className="text-color-secondary small">Set a new strong password for your account security</p>
      </div>

      <form onSubmit={handleReset}>
        <div className="mb-3 text-start">
          <label htmlFor="password" className="form-label text-color-secondary">New Password</label>
          <input
            type="password"
            className="form-control form-glass"
            id="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>
        <div className="mb-4 text-start">
          <label htmlFor="confirmPassword" className="form-label text-color-secondary">Confirm New Password</label>
          <input
            type="password"
            className="form-control form-glass"
            id="confirmPassword"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        <button type="submit" className="btn btn-premium w-100 d-flex align-items-center justify-content-center gap-2" disabled={isLoading}>
          {isLoading ? (
            <span className="spinner-border spinner-border-sm" role="status"></span>
          ) : (
            <>
              <span>Save New Password</span>
              <i className="bi bi-check-circle-fill"></i>
            </>
          )}
        </button>

        <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.9rem' }}>
          Back to <Link to="/login" className="text-gradient fw-semibold text-decoration-none">Sign In</Link>
        </p>
      </form>
    </div>
  );
};

export default ResetPassword;

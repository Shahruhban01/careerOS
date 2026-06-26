import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const { registerUser, isLoading } = useAuthStore();
  const { addToast } = useToast();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      addToast('Please fill in all fields.', 'error');
      return;
    }
    if (password.length < 6) {
      addToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      addToast('Passwords do not match.', 'error');
      return;
    }

    try {
      await registerUser(email, password);
      addToast('Account created successfully!', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Registration failed. Try again.', 'error');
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
          <i className="bi bi-rocket-takeoff fs-4"></i>
        </div>
        <h2 className="h4 fw-bold text-color-primary mt-2">Join CareerOS</h2>
        <p className="text-color-secondary small mb-0">Create your account to start managing your career search</p>
      </div>

      <form onSubmit={handleRegister}>
        <div className="mb-3 text-start">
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
        <div className="mb-3 text-start">
          <label htmlFor="password" className="form-label text-color-secondary small fw-medium">Password</label>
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
          <label htmlFor="confirmPassword" className="form-label text-color-secondary small fw-medium">Confirm Password</label>
          <input
            type="password"
            className="form-control form-glass w-100"
            id="confirmPassword"
            placeholder="Repeat your password"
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
              <span>Sign Up</span>
              <i className="bi bi-person-plus fs-5"></i>
            </>
          )}
        </button>

        <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.85rem' }}>
          Already have an account? <Link to="/login" className="text-primary fw-semibold text-decoration-none">Sign In</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;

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
    <div className="card glass-card auth-card text-center">
      <div className="mb-4">
        <i className="bi bi-rocket-takeoff-fill fs-1 text-gradient"></i>
        <h2 className="mt-2 fw-bold text-gradient">Join CareerOS</h2>
        <p className="text-color-secondary small">Create your account to start managing your career search</p>
      </div>

      <form onSubmit={handleRegister}>
        <div className="mb-3 text-start">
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
        <div className="mb-3 text-start">
          <label htmlFor="password" className="form-label text-color-secondary">Password</label>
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
          <label htmlFor="confirmPassword" className="form-label text-color-secondary">Confirm Password</label>
          <input
            type="password"
            className="form-control form-glass"
            id="confirmPassword"
            placeholder="Repeat your password"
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
              <span>Sign Up</span>
              <i className="bi bi-person-plus-fill"></i>
            </>
          )}
        </button>

        <p className="text-color-secondary mt-4 mb-0" style={{ fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login" className="text-gradient fw-semibold text-decoration-none">Sign In</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;

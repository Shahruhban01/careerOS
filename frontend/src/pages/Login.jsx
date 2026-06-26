import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';
import client from '../api/client.js';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loginMode, setLoginMode] = useState('password'); // 'password' or 'otp'
  const [step, setStep] = useState(1); // 1 = Enter Email, 2 = Enter OTP (for OTP mode only)
  const [loading, setLoading] = useState(false);
  const [debugOtp, setDebugOtp] = useState('');

  const { loginWithPasswordUser, googleLoginUser, setAuth } = useAuthStore();
  const { addToast } = useToast();

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    try {
      await loginWithPasswordUser(email, password);
      addToast('Successfully authenticated!', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Incorrect email or password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      const response = await client.post('/auth/send-otp', { email });
      addToast('Verification code sent to your email!', 'success');
      setStep(2);
      if (response.data.otp) {
        setDebugOtp(response.data.otp);
      }
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to send OTP code. Try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      addToast('Please enter a 6-digit OTP code.', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await client.post('/auth/verify-otp', { email, otp });
      const { user, accessToken, refreshToken } = response.data;
      setAuth(user, accessToken, refreshToken);
      addToast('Successfully authenticated!', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Invalid or expired OTP code.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const payloadObj = {
        email: email || 'google_developer@gmail.com',
        name: 'Google Developer',
        picture: 'https://lh3.googleusercontent.com/a/default-user'
      };
      const mockToken = `eyJhbGciOiJSUzI1NiIsImtpZCI6IjEifQ.${btoa(JSON.stringify(payloadObj))}.signature`;
      
      await googleLoginUser(mockToken);
      addToast('Google Login simulation successful!', 'success');
    } catch (error) {
      addToast('Google Sign-In failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card auth-card shadow-sm border border-theme">
      {/* Brand Header */}
      <div className="mb-4 text-center">
        <div 
          className="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary text-white mb-2" 
          style={{ width: '44px', height: '44px' }}
        >
          <i className="bi bi-rocket-takeoff fs-4"></i>
        </div>
        <h2 className="h4 fw-bold text-color-primary mt-2">Sign in to CareerOS</h2>
        <p className="text-color-secondary small mb-0">Your ultimate career management platform</p>
      </div>

      {/* Google Login Trigger */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2 mb-3 py-2"
        disabled={loading}
        style={{ fontSize: '0.85rem' }}
      >
        <i className="bi bi-google text-danger"></i>
        <span>Continue with Google</span>
      </button>

      <div className="d-flex align-items-center my-3">
        <hr className="flex-grow-1 border-theme" style={{ opacity: 0.2 }} />
        <span className="px-3 text-color-muted small" style={{ fontSize: '0.75rem', fontWeight: 500 }}>OR</span>
        <hr className="flex-grow-1 border-theme" style={{ opacity: 0.2 }} />
      </div>

      {/* Password Authentication Mode */}
      {loginMode === 'password' && (
        <form onSubmit={handlePasswordLogin}>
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
              disabled={loading}
            />
          </div>
          <div className="mb-4 text-start">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="password" className="form-label text-color-secondary small fw-medium mb-0">Password</label>
              <Link to="/forgot-password" className="text-primary small text-decoration-none fw-semibold" style={{ fontSize: '0.78rem' }}>
                Forgot?
              </Link>
            </div>
            <input
              type="password"
              className="form-control form-glass w-100"
              id="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
            {loading ? (
              <span className="spinner-border spinner-border-sm" role="status"></span>
            ) : (
              <>
                <span>Sign In</span>
                <i className="bi bi-arrow-right-short fs-5"></i>
              </>
            )}
          </button>
        </form>
      )}

      {/* OTP Authentication Mode */}
      {loginMode === 'otp' && (
        <>
          {step === 1 ? (
            <form onSubmit={handleSendOtp}>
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
                  disabled={loading}
                />
              </div>
              <button type="submit" className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
                {loading ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <span>Send Login Code</span>
                    <i className="bi bi-send-fill" style={{ fontSize: '0.85rem' }}></i>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="mb-4 text-start">
                <label htmlFor="otp" className="form-label text-color-secondary small fw-medium">One-Time Password</label>
                <input
                  type="text"
                  className="form-control form-glass text-center fs-4"
                  id="otp"
                  placeholder="000000"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                  disabled={loading}
                  style={{ letterSpacing: '6px' }}
                />
                {debugOtp && (
                  <div className="mt-3 p-2 rounded border border-theme text-center bg-body-secondary text-color-secondary" style={{ fontSize: '0.8rem' }}>
                    <span className="badge bg-primary-subtle text-primary me-2">Dev OTP</span>
                    <code>{debugOtp}</code>
                  </div>
                )}
                <p className="text-color-muted text-center mt-3 small mb-0">
                  We sent a verification code to <span className="text-color-secondary fw-semibold">{email}</span>
                </p>
              </div>
              <button type="submit" className="btn btn-primary w-100 mb-2 py-2 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
                {loading ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <span>Verify & Login</span>
                    <i className="bi bi-shield-lock"></i>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn btn-link text-color-secondary text-decoration-none w-100 mt-2 p-0"
                disabled={loading}
                style={{ fontSize: '0.8rem' }}
              >
                <i className="bi bi-arrow-left me-1"></i> Back to Email
              </button>
            </form>
          )}
        </>
      )}

      {/* Switch auth method toggles */}
      <div className="mt-4 pt-3 border-top border-theme">
        {loginMode === 'password' ? (
          <button
            type="button"
            onClick={() => setLoginMode('otp')}
            className="btn btn-link text-color-secondary text-decoration-none w-100 p-0"
            disabled={loading}
            style={{ fontSize: '0.8rem' }}
          >
            <i className="bi bi-envelope-open me-2"></i> Use Passwordless OTP Login
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { setLoginMode('password'); setStep(1); }}
            className="btn btn-link text-color-secondary text-decoration-none w-100 p-0"
            disabled={loading}
            style={{ fontSize: '0.8rem' }}
          >
            <i className="bi bi-key me-2"></i> Use Password Login
          </button>
        )}
      </div>

      <p className="text-color-secondary mt-3 mb-0" style={{ fontSize: '0.85rem' }}>
        Don't have an account? <Link to="/register" className="text-primary fw-semibold text-decoration-none">Sign Up</Link>
      </p>
    </div>
  );
};

export default Login;

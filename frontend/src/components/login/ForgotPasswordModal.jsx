import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { createOtpInputHandlers } from './otpInput';
import './ForgotPasswordContent.css';

const SEND_OTP_URL = '/api/auth/send-reset-otp';
const VERIFY_OTP_URL = '/api/auth/verify-reset-otp';
const RESET_PASSWORD_URL = '/api/auth/reset-password';
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 22;

const ForgotPasswordModal = ({
  isOpen,
  onClose,
  onSuccess,
  initialIdentifier = '',
}) => {
  const [step, setStep] = useState(1); // 1: Identifier, 2: OTP, 3: New Password
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);

  const otpInputRef = useRef(null);
  const otpInputHandlers = createOtpInputHandlers(otp, setOtp);

  // Sync initial identifier when modal opens
  useEffect(() => {
    if (isOpen) {
      setIdentifier(initialIdentifier || '');
      setStep(1);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setCountdown(0);
      setLoading(false);
    }
  }, [isOpen, initialIdentifier]);

  // Handle countdown timer for OTP resend
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Focus OTP input when transitioning to Step 2
  useEffect(() => {
    if (step === 2 && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Step 1: Request OTP by Email
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const trimmed = identifier.trim();

    if (!trimmed) {
      toast.error('Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(SEND_OTP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }

      if (response.ok && data.success) {
        toast.success(`Verification code sent to ${trimmed}! Please check your email.`);
        setStep(2);
        setCountdown(60);
      } else {
        toast.error(
          data.message
            || data.error
            || `Failed to send verification code (HTTP ${response.status}). Check the backend terminal.`
        );
      }
    } catch (err) {
      console.error('Error sending OTP:', err);
      toast.error('Unable to reach the backend. Check that the backend is running and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const trimmedOtp = otp.trim();

    if (!trimmedOtp) {
      toast.error('Please enter the 6-digit verification code');
      return;
    }

    if (trimmedOtp.length !== 6) {
      toast.error('Verification code must be 6 digits');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(VERIFY_OTP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim(), otp: trimmedOtp }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success('Verification code verified successfully!');
        setStep(3);
      } else {
        toast.error(data.message || 'Invalid verification code. Please check your email and try again.');
      }
    } catch (err) {
      console.error('Error verifying OTP:', err);
      toast.error('Failed to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP to email
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setLoading(true);

    try {
      const response = await fetch(SEND_OTP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim() }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setOtp('');
        setCountdown(60);
        toast.success(`A new verification code has been sent to ${identifier.trim()}`);
      } else {
        toast.error(data.message || 'Failed to resend code');
      }
    } catch (err) {
      console.error('Resend error:', err);
      toast.error('Failed to resend verification code');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!newPassword) {
      toast.error('New password is required');
      return;
    }

    if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH) {
      toast.error(`Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);

    const trimmed = identifier.trim();
    try {
      const response = await fetch(RESET_PASSWORD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          newPassword,
          otp,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        toast.error(data.message || 'Unable to reset your password. Please try again.');
        return;
      }

      toast.success(data.message || 'Password reset successfully! You can now sign in.');

      if (onSuccess) {
        onSuccess({
          email: trimmed,
          password: newPassword,
        });
      }

      onClose();
    } catch (err) {
      console.error('Error resetting password:', err);
      toast.error('Unable to reach the authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fp-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fp-title"
    >
      <div className="fp-modal-card">
        {/* Close button */}
        <button
          type="button"
          className="fp-close-btn"
          onClick={onClose}
          aria-label="Close"
          title="Close"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Header - Matching .login-header */}
        <div className="fp-header">
          {step > 1 && (
            <button
              type="button"
              className="auth-back-nav-btn"
              onClick={() => {
                setStep((s) => s - 1);
                if (step === 2) setOtp('');
              }}
              title={step === 2 ? 'Back to Email' : 'Back'}
              aria-label="Back"
              style={{
                marginBottom: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(146, 64, 14, 0.08)',
                color: '#92400e',
                border: '1px solid rgba(146, 64, 14, 0.2)',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
              <span>{step === 2 ? 'Back to Email' : 'Back'}</span>
            </button>
          )}

          <h2 id="fp-title" className="fp-title">
            {step === 1 && 'Forgot Password'}
            {step === 2 && 'Verify Code'}
            {step === 3 && 'Set New Password'}
          </h2>
          <p className="fp-subtitle">
            {step === 1 && 'Please enter your registered email address to receive a verification code.'}
            {step === 2 && (
              <>
                Enter the 6-digit verification code sent to{' '}
                <strong style={{ color: '#92400e' }}>{identifier}</strong>
              </>
            )}
            {step === 3 && `Please enter your new ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} character password.`}
          </p>
        </div>

        {/* Steps Progress */}
        <div className="fp-steps-indicator" aria-hidden="true">
          <div className={`fp-step-dot ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`}>
            <span className="fp-step-number">{step > 1 ? '✓' : '1'}</span>
            <span>Email</span>
          </div>
          <div className={`fp-step-line ${step > 1 ? 'completed' : ''}`} />
          <div className={`fp-step-dot ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
            <span className="fp-step-number">{step > 2 ? '✓' : '2'}</span>
            <span>Verify</span>
          </div>
          <div className={`fp-step-line ${step > 2 ? 'completed' : ''}`} />
          <div className={`fp-step-dot ${step === 3 ? 'active' : ''}`}>
            <span className="fp-step-number">3</span>
            <span>Reset</span>
          </div>
        </div>

        {/* STEP 1: Enter Email */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="fp-form">
            <div className="fp-input-group">
              <label className="fp-input-label">Email Address</label>
              <div className="fp-input-wrapper">
                <div className="fp-input-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  type="email"
                  className="fp-input"
                  placeholder="Enter your email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <button type="submit" className="fp-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="fp-spinner" />
                  <span>Sending Code to Email...</span>
                </>
              ) : (
                'Send Verification Code'
              )}
            </button>

            <p className="fp-footer-text">
              Remembered your password?{' '}
              <button type="button" className="fp-back-link" onClick={onClose}>
                Sign in
              </button>
            </p>
          </form>
        )}

        {/* STEP 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="fp-form">
            <div className="fp-input-group fp-otp-wrapper">
              <label className="fp-input-label">6-Digit Verification Code</label>
              <input
                ref={otpInputRef}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="fp-otp-input"
                placeholder="••••••"
                maxLength={6}
                value={otp}
                {...otpInputHandlers}
              />
            </div>

            <div className="fp-resend-row">
              <span>Didn't receive the email?</span>
              <button
                type="button"
                className="fp-resend-btn"
                disabled={countdown > 0 || loading}
                onClick={handleResendOtp}
              >
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
              </button>
            </div>

            <button type="submit" className="fp-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="fp-spinner" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                'Verify & Continue'
              )}
            </button>

            <p className="fp-footer-text">
              Entered wrong email?{' '}
              <button
                type="button"
                className="fp-back-link"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                }}
              >
                Change Email Address
              </button>
            </p>
          </form>
        )}

        {/* STEP 3: Set New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="fp-form">
            <div className="fp-input-group">
              <label className="fp-input-label">New Password</label>
              <div className="fp-input-wrapper">
                <div className="fp-input-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  className="fp-input"
                  placeholder="••••••••"
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={newPassword}
                  onChange={(e) => {
                    if (e.target.value.length <= PASSWORD_MAX_LENGTH) setNewPassword(e.target.value);
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  className="fp-eye-btn"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              <span className="fp-hint">Password must be between 8 and 22 characters</span>
            </div>

            <div className="fp-input-group">
              <label className="fp-input-label">Confirm New Password</label>
              <div className="fp-input-wrapper">
                <div className="fp-input-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="fp-input"
                  placeholder="••••••••"
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => {
                    if (e.target.value.length <= PASSWORD_MAX_LENGTH) setConfirmPassword(e.target.value);
                  }}
                />
                <button
                  type="button"
                  className="fp-eye-btn"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="fp-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="fp-spinner" />
                  <span>Resetting Password...</span>
                </>
              ) : (
                'Reset Password'
              )}
            </button>

            <p className="fp-footer-text">
              <button
                type="button"
                className="fp-back-link"
                onClick={() => setStep(2)}
              >
                Back to Verification
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordModal;

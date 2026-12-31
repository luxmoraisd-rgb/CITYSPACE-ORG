import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import {
  getForgotDraft,
  saveForgotDraft,
  clearForgotDraft,
  isForgotReloaded,
} from '../../utils/authDraft';
import { createOtpInputHandlers, sanitizeOtp } from './otpInput';
import './ForgotPasswordContent.css';

const SEND_OTP_URL = '/api/auth/send-reset-otp';
const VERIFY_OTP_URL = '/api/auth/verify-reset-otp';
const RESET_PASSWORD_URL = '/api/auth/reset-password';
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 22;

const ForgotPasswordContent = ({
  onClose,
  onSuccess,
  initialIdentifier = '',
}) => {
  const isReload = isForgotReloaded();

  const [step, setStep] = useState(() => {
    if (isReload) return 1;
    const draft = getForgotDraft();
    return draft?.step || 1;
  });
  const [identifier, setIdentifier] = useState(() => {
    if (isReload) return '';
    const draft = getForgotDraft();
    return draft?.identifier || '';
  });
  const [otp, setOtp] = useState(() => {
    if (isReload) return '';
    const draft = getForgotDraft();
    return sanitizeOtp(draft?.otp);
  });
  const [newPassword, setNewPassword] = useState(() => {
    if (isReload) return '';
    const draft = getForgotDraft();
    return draft?.newPassword || '';
  });
  const [confirmPassword, setConfirmPassword] = useState(() => {
    if (isReload) return '';
    const draft = getForgotDraft();
    return draft?.confirmPassword || '';
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);

  const otpInputRef = useRef(null);
  const otpInputHandlers = createOtpInputHandlers(otp, setOtp);

  // Persist forgot password inputs across tab switches, page changes, and reloads
  useEffect(() => {
    saveForgotDraft({
      step,
      identifier,
      otp,
      newPassword,
      confirmPassword,
    });
  }, [step, identifier, otp, newPassword, confirmPassword]);

  // Sync draft when returning to tab from another browser tab or window
  useEffect(() => {
    const handleSyncOnVisible = () => {
      if (document.visibilityState === 'visible') {
        const latest = getForgotDraft();
        if (latest) {
          if (latest.step !== undefined) setStep(latest.step);
          if (latest.identifier !== undefined) setIdentifier(latest.identifier);
          if (latest.otp !== undefined) setOtp(sanitizeOtp(latest.otp));
          if (latest.newPassword !== undefined) setNewPassword(latest.newPassword);
          if (latest.confirmPassword !== undefined) setConfirmPassword(latest.confirmPassword);
        }
      }
    };

    document.addEventListener('visibilitychange', handleSyncOnVisible);
    window.addEventListener('focus', handleSyncOnVisible);
    return () => {
      document.removeEventListener('visibilitychange', handleSyncOnVisible);
      window.removeEventListener('focus', handleSyncOnVisible);
    };
  }, []);

  // Clear forgot draft on page reload / unload so manual refresh clears the fields
  useEffect(() => {
    const handleBeforeUnload = () => {
      clearForgotDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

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
      clearForgotDraft();

      if (onSuccess) {
        onSuccess({
          email: trimmed,
          password: newPassword,
        });
      }

      if (onClose) {
        onClose();
      }
    } catch (err) {
      console.error('Error resetting password:', err);
      toast.error('Unable to reach the authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Back button for Step 2 (Verify) or Step 3 */}
      {step > 1 && (
        <button
          type="button"
          className="auth-back-nav-btn"
          onClick={() => {
            setStep((s) => s - 1);
            if (step === 2) setOtp('');
          }}
          title={step === 2 ? 'Back to Email' : 'Back to Verify Code'}
          aria-label="Back"
          style={{ marginBottom: '12px' }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>{step === 2 ? 'Back to Email' : 'Back'}</span>
        </button>
      )}

      {/* Header */}
      <div className="login-header">
        <div className="fp-header-icon">
          {step === 1 && (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          )}
          {step === 2 && (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          )}
          {step === 3 && (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          )}
        </div>

        <h2 className="welcome-title">
          {step === 1 && 'Forgot Password'}
          {step === 2 && 'Verify Code'}
          {step === 3 && 'Set New Password'}
        </h2>
        <p className="welcome-subtitle">
          {step === 1 && 'Enter your registered email to receive a verification code.'}
          {step === 2 && (
            <>
              Enter the 6-digit verification code sent to{' '}
              <strong style={{ color: '#ffc857' }}>{identifier}</strong>
            </>
          )}
          {step === 3 && `Create a new ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} character password for your account.`}
        </p>

        {/* Modern Connected Step Tracker */}
        <div className="fp-steps-track" aria-hidden="true">
          <div className={`fp-step-node ${step === 1 ? 'active' : 'completed'}`}>
            <span className="fp-step-circle">{step > 1 ? '✓' : '1'}</span>
            <span>Email</span>
          </div>
          <div className={`fp-step-divider-line ${step > 1 ? 'completed' : 'active'}`} />
          <div className={`fp-step-node ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
            <span className="fp-step-circle">{step > 2 ? '✓' : '2'}</span>
            <span>Verify</span>
          </div>
          <div className={`fp-step-divider-line ${step > 2 ? 'completed' : step === 2 ? 'active' : ''}`} />
          <div className={`fp-step-node ${step === 3 ? 'active' : ''}`}>
            <span className="fp-step-circle">3</span>
            <span>Reset</span>
          </div>
        </div>
      </div>

      {/* STEP 1: Email Form */}
      {step === 1 && (
        <form onSubmit={handleRequestOtp} className="login-form">
          <div className="form-inputs-spacing">
            <div className="input-group">
              <label className="input-label">Email Address</label>
              <div className="relative">
                <div className="input-icon-wrapper">
                  <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your registered email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>
          </div>

          <button type="submit" className="fp-action-btn" disabled={loading}>
            <span>{loading ? 'Sending Code to Email...' : 'Send Verification Code'}</span>
            {!loading && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            )}
          </button>

          <p className="signup-footer" style={{ marginTop: '0.85rem' }}>
            Remembered your password?{' '}
            <button
              type="button"
              className="signup-link"
              onClick={onClose}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              Sign in
            </button>
          </p>
        </form>
      )}

      {/* STEP 2: Verify Code Form */}
      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="login-form">
          <div className="form-inputs-spacing">
            <div className="input-group">
              <label className="input-label" style={{ textAlign: 'center', marginBottom: '0.4rem' }}>
                6-Digit Verification Code
              </label>
              <input
                ref={otpInputRef}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="form-input otp-box"
                placeholder="••••••"
                maxLength={6}
                value={otp}
                {...otpInputHandlers}
              />
            </div>
          </div>

          <div className="resend-row">
            <span>Didn't receive email?</span>
            <button
              type="button"
              className="signup-link"
              disabled={countdown > 0 || loading}
              onClick={handleResendOtp}
              style={{ background: 'none', border: 'none', cursor: countdown > 0 ? 'not-allowed' : 'pointer', opacity: countdown > 0 ? 0.6 : 1 }}
            >
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
            </button>
          </div>

          <button type="submit" className="fp-action-btn" disabled={loading}>
            <span>{loading ? 'Verifying Code...' : 'Verify & Continue'}</span>
            {!loading && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            )}
          </button>

          <p className="signup-footer" style={{ marginTop: '0.85rem' }}>
            Entered wrong email?{' '}
            <button
              type="button"
              className="signup-link"
              onClick={() => {
                setStep(1);
                setOtp('');
              }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              Change Email
            </button>
          </p>
        </form>
      )}

      {/* STEP 3: Set New Password Form */}
      {step === 3 && (
        <form onSubmit={handleResetPassword} className="login-form">
          <div className="form-inputs-spacing">
            <div className="input-group">
              <label className="input-label">New Password (8-16 characters)</label>
              <div className="relative">
                <div className="input-icon-wrapper">
                  <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  className="form-input"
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
                  className="password-toggle"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              <span className="reset-password-hint">Password must be 8-22 characters.</span>
            </div>

            <div className="input-group">
              <label className="input-label">Confirm New Password</label>
              <div className="relative">
                <div className="input-icon-wrapper">
                  <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="form-input"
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
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className="fp-action-btn" disabled={loading}>
            <span>{loading ? 'Resetting Password...' : 'Reset Password'}</span>
            {!loading && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            )}
          </button>

          <p className="signup-footer" style={{ marginTop: '0.85rem' }}>
            <button
              type="button"
              className="signup-link"
              onClick={() => setStep(2)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              Back to Verification
            </button>
          </p>
        </form>
      )}
    </div>
  );
};

export default ForgotPasswordContent;

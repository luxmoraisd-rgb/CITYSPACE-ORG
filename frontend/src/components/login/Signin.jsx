import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axiosInstance from '../../api/axios';
import cityspaceLogo from '../../Assets/Group 2.png';
import {
  cacheGoogleProfile,
  getCachedGoogleProfile,
  mountGoogleSignInButton,
} from '../../utils/googleProfileCache';
import ForgotPasswordContent from './ForgotPasswordContent';
import {
  getSigninDraft,
  saveSigninDraft,
  clearSigninDraft,
  clearForgotDraft,
  clearAllAuthDrafts,
  isSigninReloaded,
} from '../../utils/authDraft';
import { createOtpInputHandlers, sanitizeOtp } from './otpInput';
import './Signin.css';

const SIGNIN_API_URL = '/api/auth/login';
const STORAGE_KEY = 'app_db_users';
const AUTH_KEY = 'cityspace_user';
const PASSWORD_MAX_LENGTH = 22;

const persistAuthUser = (user) => {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    clearAllAuthDrafts();
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
  window.dispatchEvent(new Event('auth-change'));
};

const fetchAndMergeUserProfile = async (baseUser, token, fallbackPicture) => {
  if (!token) return baseUser;
  try {
    const { data: profile } = await axiosInstance.get('/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const pic =
      profile?.profilePicture ||
      baseUser.profilePicture ||
      baseUser.picture ||
      fallbackPicture;
    const resolvedId =
      profile?.userId ??
      profile?.id ??
      profile?.authId ??
      baseUser.userId ??
      baseUser.id ??
      baseUser.authId;
    return {
      ...baseUser,
      ...profile,
      ...(resolvedId != null ? { userId: String(resolvedId), id: String(resolvedId) } : {}),
      ...(pic ? { profilePicture: pic, picture: pic } : {}),
    };
  } catch (profileError) {
    console.error('Could not load the signed-in user profile:', profileError);
    return baseUser;
  }
};

const authenticateUser = (credentials) => {
  let users = [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      users = JSON.parse(stored);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
  } catch (err) {
    console.error('Error reading localStorage:', err);
  }

  const { email, password, role = 'user', provider = 'local' } = credentials;
  const trimmedInput = email?.trim().toLowerCase();

  if (provider === 'google') {
    let existingUser = users.find((u) => u.email?.toLowerCase() === trimmedInput);
    if (!existingUser) {
      existingUser = {
        id: Date.now().toString(),
        fullName: credentials.fullName || email.split('@')[0],
        email: trimmedInput,
        mobile: '',
        role,
        provider: 'google',
        createdAt: new Date().toISOString(),
      };
      users.push(existingUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
    const cleanUser = { ...existingUser };
    delete cleanUser.password;
    return { success: true, message: 'Google login successful!', user: cleanUser };
  }

  const user = users.find(
    (u) =>
      (u.email?.toLowerCase() === trimmedInput || u.mobile === trimmedInput) &&
      u.role === role
  );

  if (!user) {
    return {
      success: false,
      message: 'You are not registered. Kindly register your details.',
    };
  }

  if (user.password !== password) {
    return { success: false, message: 'Incorrect password. Please try again.' };
  }

  const cleanUser = { ...user };
  delete cleanUser.password;

  return { success: true, message: 'Login successful!', user: cleanUser };
};

const Signin = ({ onSuccess, initialShowForgotPassword = false }) => {
  const isReload = isSigninReloaded();

  const [formData, setFormData] = useState(() => {
    if (isReload) {
      return {
        email: '',
        password: '',
      };
    }
    const draft = getSigninDraft();
    return {
      email: draft?.email || '',
      password: draft?.password || '',
    };
  });
  const [userType] = useState('user');
  const [awaitingLoginOtp, setAwaitingLoginOtp] = useState(() => {
    if (isReload) return false;
    const draft = getSigninDraft();
    return Boolean(draft?.awaitingLoginOtp);
  });
  const [loginOtp, setLoginOtp] = useState(() => {
    if (isReload) return '';
    const draft = getSigninDraft();
    return sanitizeOtp(draft?.loginOtp);
  });
  const [loginOtpResendCountdown, setLoginOtpResendCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionExpired] = useState(
    new URLSearchParams(window.location.search).get('expired') === 'true'
  );
  const [showForgotPassword, setShowForgotPassword] = useState(() => {
    if (isReload) return false;
    const draft = getSigninDraft();
    return Boolean(
      draft?.showForgotPassword ||
      initialShowForgotPassword ||
      new URLSearchParams(window.location.search).get('forgot') === 'true'
    );
  });
  const googleButtonRef = useRef(null);

  const navigate = useNavigate();
  const loginOtpInputHandlers = createOtpInputHandlers(loginOtp, setLoginOtp);

  // Persist form inputs across tab switches, page changes, and reloads
  useEffect(() => {
    saveSigninDraft({
      email: formData.email,
      password: formData.password,
      awaitingLoginOtp,
      loginOtp,
      showForgotPassword,
    });
  }, [formData, awaitingLoginOtp, loginOtp, showForgotPassword]);

  // Sync draft when returning to tab from another browser tab or window
  useEffect(() => {
    const handleSyncOnVisible = () => {
      if (document.visibilityState === 'visible') {
        const latest = getSigninDraft();
        if (latest) {
          setFormData((prev) => {
            const nextEmail = latest.email !== undefined ? latest.email : prev.email;
            const nextPass = latest.password !== undefined ? latest.password : prev.password;
            if (nextEmail !== prev.email || nextPass !== prev.password) {
              return { ...prev, email: nextEmail, password: nextPass };
            }
            return prev;
          });
          if (latest.awaitingLoginOtp !== undefined) setAwaitingLoginOtp(latest.awaitingLoginOtp);
          if (latest.loginOtp !== undefined) setLoginOtp(sanitizeOtp(latest.loginOtp));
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

  // Clear signin and forgot drafts on page reload / unload so manual refresh gives a fresh form
  useEffect(() => {
    const handleBeforeUnload = () => {
      clearSigninDraft();
      clearForgotDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    if (!awaitingLoginOtp || loginOtpResendCountdown <= 0) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setLoginOtpResendCountdown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [awaitingLoginOtp, loginOtpResendCountdown]);

  const handlePasswordResetSuccess = ({ email, password }) => {
    setFormData((prev) => ({
      ...prev,
      email: email || prev.email,
      password: password || prev.password,
    }));
  };

  useEffect(() => {
    const clientId =
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      '667161676412-elje193sas1r9v50lrti7adg45o8huln.apps.googleusercontent.com';

    if (!clientId) {
      console.error('VITE_GOOGLE_CLIENT_ID is not configured.');
      return undefined;
    }

    const handleGoogleResponse = async (response) => {
      try {
        const user = JSON.parse(atob(response.credential.split('.')[1]));
        const loggedInUser = {
          email: user.email,
          name: user.name,
          picture: user.picture,
          profilePicture: user.picture,
          role: userType,
          provider: 'google',
        };

        try {
          const res = await fetch(SIGNIN_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loggedInUser),
          });
          const data = await res.json();
          if (res.ok && data.success !== false) {
            toast.success(data.message || 'Google login successful!');
            let authenticatedUser = {
              ...loggedInUser,
              ...(data.user || {}),
              token: data.token || loggedInUser.token,
            };
            authenticatedUser = await loadSavedProfilePicture(authenticatedUser);
            const profilePicture =
              authenticatedUser.profilePicture ||
              authenticatedUser.picture ||
              user.picture;
            authenticatedUser = {
              ...authenticatedUser,
              profilePicture,
              picture: profilePicture,
            };
            cacheGoogleProfile(authenticatedUser);
            persistAuthUser(authenticatedUser);
            if (onSuccess) onSuccess(authenticatedUser);
            else navigate('/');
            return;
          }
        } catch (apiErr) {
          console.warn('Backend server offline:', apiErr.message);
          const authResult = authenticateUser(loggedInUser);
          const authenticatedUser = {
            ...loggedInUser,
            ...(authResult?.user || {}),
            picture: user.picture,
            profilePicture: user.picture,
          };
          cacheGoogleProfile(authenticatedUser);
          persistAuthUser(authenticatedUser);
          toast.success('Google login successful!');
          if (onSuccess) onSuccess(authenticatedUser);
          else navigate('/');
          return;
        }
      } catch (error) {
        console.error('Google login failed:', error);
        toast.error('Unable to sign in with Google');
      }
    };

    return mountGoogleSignInButton({
      clientId,
      container: googleButtonRef.current,
      callback: handleGoogleResponse,
      buttonOptions: {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'signin_with',
      },
    });
  }, [navigate, onSuccess, userType]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'email') {
      if (/^\d*$/.test(value)) {
        if (value.length > 10) return;
      }
    }
    if (name === 'password') {
      if (value.length > PASSWORD_MAX_LENGTH) return;
    }
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const validateForm = () => {
    const { email, password } = formData;
    const trimmedInput = email.trim();

    if (!trimmedInput) {
      toast.error('Email address is required');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedInput)) {
      toast.error('Please enter a valid email address');
      return false;
    }

    if (!password) {
      toast.error('Password is required');
      return false;
    }

    // "At most" (not "exactly") so existing users with shorter passwords can still sign in
    if (password.length > PASSWORD_MAX_LENGTH) {
      toast.error(`Password must be at most ${PASSWORD_MAX_LENGTH} characters`);
      return false;
    }

    return true;
  };

  const handleResendLoginOtp = async () => {
    if (loginOtpResendCountdown > 0 || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(SIGNIN_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          role: userType,
          provider: 'local',
        }),
      });
      const dataText = await response.text();

      if (!response.ok || !dataText.toLowerCase().includes('login otp sent')) {
        toast.error(dataText || 'Failed to resend login verification code');
        return;
      }

      setLoginOtp('');
      setLoginOtpResendCountdown(30);
      toast.success('A new verification code was sent to your email.');
    } catch (error) {
      console.error('Backend login OTP resend request failed:', error);
      toast.error('Unable to connect to the authentication backend.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (awaitingLoginOtp) {
      if (!loginOtp.trim()) {
        toast.error('Please enter the login verification code');
        return;
      }

      setIsSubmitting(true);
      try {
        const response = await fetch('/api/auth/verify-login-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            otp: loginOtp,
          }),
        });
        const data = await response.json();

        if (!response.ok || !data.token) {
          toast.error(data.message || 'OTP verification failed');
          return;
        }

        const cached = getCachedGoogleProfile(data.email || formData.email);
        const resolvedUserId = String(data.userId || data.id || (data.authId != null ? data.authId : '') || data.email || formData.email || '');
        const authenticatedUser = await fetchAndMergeUserProfile(
          {
            ...cached,
            ...data,
            userId: resolvedUserId,
            id: resolvedUserId,
          },
          data.token,
          cached?.picture
        );
        persistAuthUser(authenticatedUser);
        toast.success(data.message || 'Login successful!');
        setTimeout(() => {
          if (onSuccess) {
            onSuccess(authenticatedUser);
          } else {
            navigate('/');
          }
        }, 1000);
      } catch (error) {
        console.error('Backend OTP verification request failed:', error);
        toast.error('Unable to connect to the authentication backend.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const payload = {
      email: formData.email,
      password: formData.password,
      role: userType,
      provider: 'local',
    };

    setIsSubmitting(true);
    try {
      const response = await fetch(SIGNIN_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const dataText = await response.text();

      if (response.ok && dataText.toLowerCase().includes('login otp sent')) {
        setAwaitingLoginOtp(true);
        setLoginOtpResendCountdown(30);
        toast.info(dataText);
        return;
      }

      const cooldownMatch = dataText.match(/wait\s+(\d+)\s+seconds?/i);
      if (response.ok && cooldownMatch) {
        setAwaitingLoginOtp(true);
        setLoginOtpResendCountdown(Number(cooldownMatch[1]));
        toast.info(dataText);
        return;
      }

      if (response.ok) {
        try {
          const data = JSON.parse(dataText);
          toast.success(data.message || 'Login successful!');
          const cached = getCachedGoogleProfile(data.email || payload.email);
          const authenticatedUser = await fetchAndMergeUserProfile(
            {
              ...cached,
              ...data,
              ...(cached?.picture
                ? { picture: cached.picture, profilePicture: cached.picture }
                : {}),
            },
            data.token,
            cached?.picture
          );

          persistAuthUser(authenticatedUser);
          setTimeout(() => {
            if (onSuccess) {
              onSuccess(authenticatedUser);
            } else {
              navigate('/');
            }
          }, 1000);
        } catch {
          toast.error(dataText || 'Login failed');
        }
        return;
      } else {
        toast.error(dataText || 'Login failed');
        return;
      }
    } catch (networkErr) {
      console.error('Backend authentication request failed:', networkErr);
      toast.error('Unable to connect to the authentication backend.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />

      <div className="login-section">
        <div className="login-card">
          <aside className="auth-brand-panel">
            <div className="auth-brand-lockup">
              <img className="auth-brand-logo" src={cityspaceLogo} alt="Cityspace" />
            </div>
          </aside>

          <div className="login-content">
            {showForgotPassword ? (
              <ForgotPasswordContent
                onClose={() => setShowForgotPassword(false)}
                onSuccess={handlePasswordResetSuccess}
                initialIdentifier=""
              />
            ) : (
              <>
                {sessionExpired && (
                  <div className="session-expired-alert">
                    <svg
                      className="session-expired-icon"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <span className="session-expired-text">
                      Your session has expired. Please sign in again.
                    </span>
                  </div>
                )}

                <div className="login-header">
                  <h2 className="welcome-title">Welcome to Cityspace</h2>
                  <p className="welcome-subtitle">Please enter your details to sign in.</p>

                  <div className="google-auth-btn-wrapper">
                    <button
                      type="button"
                      className="custom-google-btn"
                      onClick={() => window.google?.accounts?.id?.prompt()}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                        className="google-svg-logo"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                        />
                      </svg>
                      <span>Sign in with Google</span>
                    </button>
                    <div
                      ref={googleButtonRef}
                      className="hidden-google-iframe"
                      aria-label="Sign in with Google"
                    />
                  </div>

                  <div className="divider-container">
                    <div className="divider-line"></div>
                    <span className="divider-text">Or sign in with email</span>
                    <div className="divider-line"></div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                  <div className="form-inputs-spacing">
                    <div className="input-group">
                      <label className="input-label">Email Address</label>
                      <div className="relative">
                        <div className="input-icon-wrapper">
                          <svg
                            className="input-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                        <input
                          type="text"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          className="form-input"
                          placeholder="Enter your email"
                        />
                      </div>
                    </div>

                    <div className="input-group">
                      <label className="input-label">Password</label>
                      <div className="relative">
                        <div className="input-icon-wrapper">
                          <svg
                            className="input-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                            />
                          </svg>
                        </div>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          className="form-input"
                          placeholder="••••••••"
                          maxLength={PASSWORD_MAX_LENGTH}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                            </svg>
                          ) : (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {awaitingLoginOtp && (
                    <div className="input-group">
                      <label className="input-label" htmlFor="login-otp">
                        Login verification code
                      </label>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={loginOtp}
                        {...loginOtpInputHandlers}
                        className="form-input"
                        placeholder="Enter the verification code"
                      />
                      <div className="login-otp-resend">
                        <span aria-live="polite">
                          {loginOtpResendCountdown > 0
                            ? `Resend code in ${loginOtpResendCountdown}s`
                            : "Didn't receive a code?"}
                        </span>
                        <button
                          type="button"
                          className="forgot-password-link"
                          onClick={handleResendLoginOtp}
                          disabled={isSubmitting || loginOtpResendCountdown > 0}
                        >
                          Resend code
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="remember-forgot-container">
                    <div className="text-sm">
                      <button
                        type="button"
                        className="forgot-password-link"
                        onClick={() => setShowForgotPassword(true)}
                      >
                        Forgot password?
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="submit-btn" disabled={isSubmitting}>
                    {isSubmitting
                      ? 'Please wait...'
                      : awaitingLoginOtp
                        ? 'Verify OTP'
                        : 'Sign In'}
                  </button>

                  <p className="signup-footer">
                    Don't have an account?{' '}
                    <Link to="/signup" className="signup-link">
                      Sign up
                    </Link>
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signin;
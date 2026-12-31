import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { cacheGoogleProfile, mountGoogleSignInButton } from '../../utils/googleProfileCache';
import backgroundImage from '../../Assets/auth-bg.jpg';
import cityspaceLogo from '../../Assets/Group 2.png';
import {
  getSignupDraft,
  saveSignupDraft,
  clearSignupDraft,
  getSigninDraft,
  clearAllAuthDrafts,
} from '../../utils/authDraft';
import { createOtpInputHandlers, sanitizeOtp } from './otpInput';
import './Signup.css';

const SIGNUP_API_URL = '/api/auth/register';
const STORAGE_KEY = 'app_db_users';
const AUTH_KEY = 'cityspace_user';

const termsSections = [
  {
    title: '1. Acceptance of Terms',
    content: 'By creating an account or using City Space, you agree to these Terms of Service and all applicable laws.',
  },
  {
    title: '2. User Accounts',
    content: 'You are responsible for providing accurate information and keeping your account credentials secure.',
  },
  {
    title: '3. Bookings and Payments',
    content: 'Prices, availability, bookings, cancellations, and refunds are subject to the rules displayed for each service.',
  },
  {
    title: '4. Acceptable Use',
    content: 'You may not misuse City Space, attempt unauthorized access, or use the platform for unlawful activity.',
  },
  {
    title: '5. Changes to the Service',
    content: 'City Space may update or improve its features, policies, and pricing with notice when required.',
  },
];

const privacySections = [
  {
    title: '1. Information We Collect',
    content: 'We collect account details such as your name, email address, mobile number, and service preferences.',
  },
  {
    title: '2. How We Use Information',
    content: 'Your information is used to provide bookings, account support, security, communication, and platform improvements.',
  },
  {
    title: '3. Information Sharing',
    content: 'We share necessary information only with service providers and partners needed to fulfill your requests.',
  },
  {
    title: '4. Data Security',
    content: 'We use reasonable safeguards to protect personal information, but no online transmission can be guaranteed completely secure.',
  },
  {
    title: '5. Your Choices',
    content: 'You may request access, correction, or deletion of eligible personal information by contacting City Space support.',
  },
];

const isGmailDomainTypo = (email) => {
  const domain = email.split('@').pop()?.toLowerCase() || '';
  const target = 'gmail.com';
  const distances = Array.from({ length: target.length + 1 }, (_, index) => index);

  for (let row = 1; row <= domain.length; row += 1) {
    let diagonal = distances[0];
    distances[0] = row;

    for (let column = 1; column <= target.length; column += 1) {
      const previous = distances[column];
      distances[column] = Math.min(
        distances[column] + 1,
        distances[column - 1] + 1,
        diagonal + (domain[row - 1] === target[column - 1] ? 0 : 1)
      );
      diagonal = previous;
    }
  }

  return domain !== target && distances[target.length] <= 2;
};

// Indian mobile number validation (10 digits starting with 6, 7, 8, or 9)
const validateIndianMobile = (value) => {
  const digits = String(value || '').trim().replace(/\D/g, '');
  if (!digits) {
    return 'Mobile number is required';
  }
  if (!/^[6-9]/.test(digits)) {
    return 'Indian mobile numbers must start with 6, 7, 8, or 9';
  }
  if (digits.length !== 10) {
    return `Mobile number must be exactly 10 digits (currently ${digits.length})`;
  }
  if (/^(\d)\1{9}$/.test(digits)) {
    return 'Please enter a valid 10-digit Indian mobile number';
  }
  return null;
};

const isIndianMobileValid = (value) => {
  const digits = String(value || '').trim().replace(/\D/g, '');
  return digits.length === 10 && /^[6-9]\d{9}$/.test(digits) && !/^(\d)\1{9}$/.test(digits);
};

const persistAuthUser = (user) => {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    clearAllAuthDrafts();
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
  window.dispatchEvent(new Event('auth-change'));
};

const saveToLocalDb = (userData) => {
  let users = [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      users = JSON.parse(stored);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
  } catch (err) {
    console.error('Error accessing localStorage:', err);
  }

  const { fullName, email, mobile, password, role = 'user', provider = 'local' } = userData;
  const lowerEmail = email?.toLowerCase().trim();

  if (provider === 'google') {
    let existingUser = users.find((u) => u.email?.toLowerCase() === lowerEmail);
    if (!existingUser) {
      existingUser = {
        id: Date.now().toString(),
        fullName: fullName || email.split('@')[0],
        email: lowerEmail,
        mobile: mobile || '',
        role,
        provider: 'google',
        createdAt: new Date().toISOString(),
      };
      users.push(existingUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
    const cleanUser = { ...existingUser };
    delete cleanUser.password;
    return { success: true, message: 'Google account connected successfully!', user: cleanUser };
  }

  const emailMatch = users.find((u) => u.email?.toLowerCase() === lowerEmail);
  if (emailMatch) {
    return { success: false, message: 'User with this email already exists.' };
  }

  if (mobile) {
    const mobileMatch = users.find((u) => u.mobile === mobile.trim());
    if (mobileMatch) {
      return { success: false, message: 'User with this mobile number already exists.' };
    }
  }

  const newUser = {
    id: Date.now().toString(),
    fullName: fullName ? fullName.trim() : '',
    email: lowerEmail,
    mobile: mobile ? mobile.trim() : '',
    password,
    role,
    provider: 'local',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));

  const cleanUser = { ...newUser };
  delete cleanUser.password;

  return { success: true, message: 'Account created successfully!', user: cleanUser };
};

const isSignupReloaded = () => {
  try {
    const navEntries = performance.getEntriesByType('navigation');
    const isReload =
      (navEntries && navEntries[0]?.type === 'reload') ||
      (window.performance && window.performance.navigation?.type === 1);
    const lastHandled = sessionStorage.getItem('cs_signup_last_time_origin');
    const currentOrigin = String(
      performance.timeOrigin || window.performance?.timing?.navigationStart || Date.now()
    );

    if (isReload && lastHandled !== currentOrigin) {
      clearSignupDraft();
      sessionStorage.setItem('cs_signup_last_time_origin', currentOrigin);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
};

const Signup = ({ onSuccess }) => {
  const isReload = isSignupReloaded();

  const [formData, setFormData] = useState(() => {
    if (isReload) {
      return {
        fullName: '',
        email: '',
        mobile: '',
        password: '',
        confirmPassword: '',
      };
    }
    const draft = getSignupDraft();
    return {
      fullName: draft?.fullName || '',
      email: draft?.email || '',
      mobile: draft?.mobile || '',
      password: draft?.password || '',
      confirmPassword: draft?.confirmPassword || '',
    };
  });
  const [userType, setUserType] = useState(() => {
    if (isReload) return 'user';
    const draft = getSignupDraft();
    return draft?.userType || 'user';
  });
  const [agreeTerms, setAgreeTerms] = useState(() => {
    if (isReload) return false;
    const draft = getSignupDraft();
    return Boolean(draft?.agreeTerms);
  });
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [termsActiveTab, setTermsActiveTab] = useState('terms');
  const [hasReadTerms, setHasReadTerms] = useState(() => {
    if (isReload) return false;
    const draft = getSignupDraft();
    return Boolean(draft?.hasReadTerms || draft?.agreeTerms);
  });
  const [hasReadPrivacy, setHasReadPrivacy] = useState(() => {
    if (isReload) return false;
    const draft = getSignupDraft();
    return Boolean(draft?.hasReadPrivacy || draft?.agreeTerms);
  });
  const [showOtp, setShowOtp] = useState(() => {
    if (isReload) return false;
    const draft = getSignupDraft();
    return Boolean(draft?.showOtp);
  });
  const [otp, setOtp] = useState(() => {
    if (isReload) return '';
    const draft = getSignupDraft();
    return sanitizeOtp(draft?.otp);
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showPasswordRequirements, setShowPasswordRequirements] = useState(false);
  const signupInProgressRef = useRef(false);
  const googleButtonRef = useRef(null);

  const navigate = useNavigate();
  const otpInputHandlers = createOtpInputHandlers(otp, setOtp);

  // Persist signup form inputs across tab switches, page changes, and reloads
  useEffect(() => {
    saveSignupDraft({
      fullName: formData.fullName,
      email: formData.email,
      mobile: formData.mobile,
      password: formData.password,
      confirmPassword: formData.confirmPassword,
      userType,
      agreeTerms,
      hasReadTerms,
      hasReadPrivacy,
      showOtp,
      otp,
    });
  }, [formData, userType, agreeTerms, hasReadTerms, hasReadPrivacy, showOtp, otp]);

  // Sync draft when returning to tab from another browser tab or window
  useEffect(() => {
    const handleSyncOnVisible = () => {
      if (document.visibilityState === 'visible') {
        const latest = getSignupDraft();
        if (latest) {
          setFormData((prev) => {
            const nextName = latest.fullName !== undefined ? latest.fullName : prev.fullName;
            const nextEmail = latest.email !== undefined ? latest.email : prev.email;
            const nextMob = latest.mobile !== undefined ? latest.mobile : prev.mobile;
            const nextPass = latest.password !== undefined ? latest.password : prev.password;
            const nextConf = latest.confirmPassword !== undefined ? latest.confirmPassword : prev.confirmPassword;
            if (
              nextName !== prev.fullName ||
              nextEmail !== prev.email ||
              nextMob !== prev.mobile ||
              nextPass !== prev.password ||
              nextConf !== prev.confirmPassword
            ) {
              return {
                ...prev,
                fullName: nextName,
                email: nextEmail,
                mobile: nextMob,
                password: nextPass,
                confirmPassword: nextConf,
              };
            }
            return prev;
          });
          if (latest.userType !== undefined) setUserType(latest.userType);
          if (latest.agreeTerms !== undefined) setAgreeTerms(latest.agreeTerms);
          if (latest.hasReadTerms !== undefined) setHasReadTerms(latest.hasReadTerms);
          if (latest.hasReadPrivacy !== undefined) setHasReadPrivacy(latest.hasReadPrivacy);
          if (latest.showOtp !== undefined) setShowOtp(latest.showOtp);
          if (latest.otp !== undefined) setOtp(sanitizeOtp(latest.otp));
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

  // Clear signup draft on page reload so refreshing the page starts with a clean form
  useEffect(() => {
    const handleBeforeUnload = () => {
      clearSignupDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);
  const passwordRequirements = [
    {
      label: '8 to 22 characters',
      met: formData.password.length >= 8 && formData.password.length <= 22,
    },
    { label: 'At least one uppercase letter (A–Z)', met: /[A-Z]/.test(formData.password) },
    { label: 'At least one lowercase letter (a–z)', met: /[a-z]/.test(formData.password) },
    { label: 'At least one number (0–9)', met: /\d/.test(formData.password) },
    {
      label: 'At least one special character (@, #, $, !)',
      met: /[@#$!]/.test(formData.password),
    },
  ];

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
        const registeredUser = {
          name: user.name,
          email: user.email,
          picture: user.picture,
          profilePicture: user.picture,
          role: userType,
          provider: 'google',
        };

        try {
          const res = await fetch(SIGNUP_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(registeredUser),
          });
          const data = await res.json();
          if (res.ok && data.success !== false) {
            const signedUpUser = { ...registeredUser, ...(data.user || {}) };
            cacheGoogleProfile(signedUpUser);
            toast.success('Account created successfully!');
            persistAuthUser(signedUpUser);
            if (onSuccess) onSuccess(signedUpUser);
            else navigate('/');
            return;
          }
        } catch (apiErr) {
          console.warn('Backend server offline, saving locally:', apiErr.message);
          const localResult = saveToLocalDb(registeredUser);
          if (localResult.success) {
            cacheGoogleProfile(localResult.user);
            toast.success('Account created successfully!');
            persistAuthUser(localResult.user);
            if (onSuccess) onSuccess(localResult.user);
            else navigate('/');
            return;
          }
          toast.error('Network error: Unable to connect to backend.');
        }
      } catch (error) {
        console.error('Google signup failed:', error);
        toast.error('Unable to sign up with Google');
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
        text: 'signup_with',
      },
    });
  }, [navigate, onSuccess, userType]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'password' && value.length > 22) return;
    if (name === 'confirmPassword' && value.length > 22) return;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleMobileChange = (e) => {
    let digits = e.target.value.replace(/\D/g, '');
    // Gracefully handle pasted numbers with country code +91 or leading 0
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    digits = digits.slice(0, 10);
    setFormData((current) => ({ ...current, mobile: digits }));
  };

  const validateForm = () => {
    const { fullName, email, mobile, password, confirmPassword } = formData;

    if (!fullName.trim()) {
      toast.error('Full name is required');
      return false;
    }

    if (!email.trim()) {
      toast.error('Email address is required');
      return false;
    }

    const emailRegex =
      /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,63}$/;
    if (!emailRegex.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return false;
    }

    if (isGmailDomainTypo(email.trim())) {
      toast.error('Please check your email domain. Did you mean gmail.com?');
      return false;
    }

    const mobileError = validateIndianMobile(mobile);
    if (mobileError) {
      toast.error(mobileError);
      return false;
    }

    if (!password) {
      toast.error('Password is required');
      return false;
    }

    if (password.length < 8 || password.length > 22) {
      toast.error('Password must be between 8 and 22 characters');
      return false;
    }

    if (!/[A-Z]/.test(password)) {
      toast.error('Password must contain at least one uppercase letter');
      return false;
    }

    if (!/[a-z]/.test(password)) {
      toast.error('Password must contain at least one lowercase letter');
      return false;
    }

    if (!/\d/.test(password)) {
      toast.error('Password must contain at least one number');
      return false;
    }

    if (!/[@#$!]/.test(password)) {
      toast.error('Password must contain at least one special character (@, #, $, !)');
      return false;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return false;
    }

    if (!agreeTerms) {
      setTermsActiveTab(!hasReadTerms ? 'terms' : 'privacy');
      if (!hasReadTerms) setHasReadTerms(true);
      else setHasReadPrivacy(true);
      setTermsModalOpen(true);
      toast.info('Please read both Terms of Service & Privacy Policy to agree.');
      return false;
    }

    return true;
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error('Please enter the OTP');
      return;
    }

    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp }),
      });
      const dataText = await response.text();

      if (response.ok && dataText.toLowerCase().includes("successfully")) {
        toast.success('Account created successfully!');
        clearSignupDraft();
        setTimeout(() => {
          if (onSuccess) {
            onSuccess(formData);
          } else {
            navigate('/signin');
          }
        }, 1500);
      } else {
        toast.error(dataText || 'OTP verification failed');
      }
    } catch (err) {
      console.warn('Backend server offline:', err.message);
      toast.error('Network error. Please try again.');
    }
  };

  const handleResendOtp = async () => {
    if (signupInProgressRef.current) {
      return;
    }

    signupInProgressRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/resend-registration-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email }),
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = null;
      }
      const responseMessage =
        typeof responseData?.message === 'string'
          ? responseData.message
          : responseText;

      if (response.ok) {
        toast.success(responseMessage || 'A new verification OTP was sent to your email.');
      } else {
        toast.error(responseMessage || `Unable to resend OTP (HTTP ${response.status}).`);
      }
    } catch (error) {
      console.error('Unable to resend signup OTP:', error);
      toast.error('Unable to resend OTP. Please try again.');
    } finally {
      signupInProgressRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (showOtp) {
      await handleResendOtp();
      return;
    }

    if (signupInProgressRef.current) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    signupInProgressRef.current = true;
    setIsSubmitting(true);

    const payload = {
      name: formData.fullName,
      email: formData.email,
      phone: formData.mobile,
      password: formData.password,
      role: userType,
      provider: 'local',
    };

    try {
      const response = await fetch(SIGNUP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = null;
      }
      const responseMessage =
        typeof responseData?.message === 'string'
          ? responseData.message
          : responseText;

      if (response.ok && responseMessage.toLowerCase().includes('successful')) {
        toast.success('Account created successfully!');
        setShowOtp(true);
        return;
      } else {
        const containsServerTrace =
          responseMessage.length > 300 ||
          /org\.springframework|at\s+[\w.$]+\(|exception|stacktrace/i.test(responseMessage);
        toast.error(
          containsServerTrace
            ? 'Unable to create your account right now. Please try again.'
            : responseMessage || `Signup failed (HTTP ${response.status}).`
        );
        return;
      }
    } catch (networkErr) {
      console.error('Backend signup failed:', networkErr);
      toast.error(
        'Unable to connect to the authentication backend. Please try again; email verification is required to sign up.'
      );
    } finally {
      signupInProgressRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="signup-page-wrapper">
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

      <div className="mainBanner">
        <img src={backgroundImage} alt="" className="image" />
        <div className="mainBanner-overlay"></div>
      </div>

      <div className="signup-section">
        <div className="signup-card">
          <aside className="auth-brand-panel">
            <div className="auth-brand-lockup">
              <img className="auth-brand-logo" src={cityspaceLogo} alt="Cityspace" />
            </div>
          </aside>
          <div className="signup-content">
            {showOtp ? (
              <div className="otp-verification-container">
                <button
                  type="button"
                  className="auth-back-nav-btn"
                  onClick={() => setShowOtp(false)}
                  title="Back to Sign Up"
                  aria-label="Back to Sign Up"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                    <polyline points="15 18 9 12 15 6"></polyline>
                  </svg>
                  <span>Back to Sign Up</span>
                </button>

                <div className="otp-icon-pod" aria-hidden="true">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>

                <h2 className="otp-verification-title">Verify Your Email</h2>
                <p className="otp-verification-subtitle">
                  We've sent an OTP to <span className="otp-highlight-email">{formData.email}</span>
                </p>

                <form onSubmit={handleVerifyOtp} className="signup-form" style={{ marginTop: '1.25rem', width: '100%' }}>
                  <div className="input-group">
                    <label className="input-label" style={{ textAlign: 'center', color: '#ffffff' }}>
                      Enter 6-Digit OTP
                    </label>
                    <div className="otp-input-shell">
                      <div className="otp-digit-slots" aria-hidden="true">
                        {Array.from({ length: 6 }, (_, index) => (
                          <span
                            className={`otp-digit-slot${index === Math.min(otp.length, 5) ? ' is-active' : ''}`}
                            key={index}
                          >
                            {otp[index] || ''}
                          </span>
                        ))}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="••••••"
                        maxLength={6}
                        value={otp}
                        autoComplete="one-time-code"
                        {...otpInputHandlers}
                        className="otp-input-field"
                        aria-label="Enter 6-digit OTP"
                        autoFocus
                      />
                    </div>
                  </div>

                  <button type="submit" className="submit-btn" disabled={!otp.trim()}>
                    Verify OTP
                  </button>

                  <div className="otp-actions-footer">
                    <span>Didn't receive the OTP?</span>
                    <button
                      type="button"
                      className="terms-link-btn"
                      onClick={handleSubmit}
                    >
                      Resend Code
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                <div className="signup-header">
                  <h2 className="signup-title">City Space</h2>
                  <p className="signup-subtitle">Create an account to get started</p>



                  <div className="google-auth-btn-wrapper">
                    <button
                      type="button"
                      className="custom-google-btn"
                      onClick={() => window.google?.accounts?.id?.prompt()}
                    >
                      <svg viewBox="0 0 24 24" width="20" height="20" className="google-svg-logo" aria-hidden="true">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                      </svg>
                      <span>Sign up with Google</span>
                    </button>
                    <div ref={googleButtonRef} className="hidden-google-iframe" aria-label="Sign up with Google" />
                  </div>

                  <div className="divider-container">
                    <div className="divider-line"></div>
                    <span className="divider-text">Or sign up with email</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="signup-form">
                  <div className="form-inputs-spacing">
                    <div className="input-group">
                      <label className="input-label">Full Name</label>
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
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                        </div>
                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleChange}
                          className="form-input"
                          placeholder="Enter your full name"
                        />
                      </div>
                    </div>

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
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          className="form-input"
                          placeholder="name@example.com"
                        />
                      </div>
                    </div>

                    <div className="input-group">
                      <label className="input-label">Mobile Number</label>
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
                              d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                            />
                          </svg>
                        </div>
                        <span className="mobile-phone-prefix">+91 |</span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          name="mobile"
                          value={formData.mobile}
                          onChange={handleMobileChange}
                          className={`form-input mobile-phone-input ${
                            formData.mobile && !/^[6-9]/.test(formData.mobile)
                              ? 'form-input-invalid'
                              : isIndianMobileValid(formData.mobile)
                              ? 'form-input-valid'
                              : ''
                          }`}
                          placeholder="Enter Phone Number"
                          maxLength={10}
                        />
                        {formData.mobile && (
                          <div className="mobile-status-indicator" aria-hidden="true">
                            {isIndianMobileValid(formData.mobile) ? (
                              <span className="mobile-badge-valid" title="Valid Indian mobile number">✓</span>
                            ) : !/^[6-9]/.test(formData.mobile) ? (
                              <span className="mobile-badge-invalid" title="Must start with 6, 7, 8, or 9">!</span>
                            ) : null}
                          </div>
                        )}
                      </div>
                      {formData.mobile && (
                        <div className="mobile-hint-wrapper">
                          {!/^[6-9]/.test(formData.mobile) ? (
                            <span className="mobile-validation-hint mobile-hint-error">
                              Indian mobile numbers must start with 6, 7, 8, or 9
                            </span>
                          ) : formData.mobile.length < 10 ? (
                            <span className="mobile-validation-hint mobile-hint-info">
                              {10 - formData.mobile.length} more digit{10 - formData.mobile.length > 1 ? 's' : ''} needed
                            </span>
                          ) : isIndianMobileValid(formData.mobile) ? (
                            <span className="mobile-validation-hint mobile-hint-success">
                              ✓ Valid 10-digit Indian mobile number
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div
                      className="input-group"
                      onFocus={() => setShowPasswordRequirements(true)}
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                          setShowPasswordRequirements(false);
                        }
                      }}
                    >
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
                          maxLength={22}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {(showPasswordRequirements || (formData.password.length > 0 && !passwordRequirements.every((r) => r.met))) && (
                        <ul className="password-requirements" aria-label="Password requirements" aria-live="polite">
                          {passwordRequirements.map(({ label, met }) => (
                            <li
                              key={label}
                              className={`password-requirement${met ? ' password-requirement-met' : ''}`}
                            >
                              <span className="password-requirement-indicator" aria-hidden="true">
                                {met ? '✓' : '○'}
                              </span>
                              {label}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="input-group">
                      <label className="input-label">Confirm Password</label>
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
                              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                            />
                          </svg>
                        </div>
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          className="form-input"
                          placeholder="Confirm your password"
                          maxLength={22}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowConfirmPassword((visible) => !visible)}
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        >
                          {showConfirmPassword ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.88 4.24A10.4 10.4 0 0112 4c5 0 9 4 9 8a7.9 7.9 0 01-1.64 3.5M6.61 6.61C4.4 8.1 3 10 3 12c0 4 4 8 9 8a9.8 9.8 0 004.39-1.04" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M3 12c0-4 4-8 9-8s9 4 9 8-4 8-9 8-9-4-9-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                  </div>

                  <div className="terms-container">
                    <input
                      id="agree-terms"
                      name="agree-terms"
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => {
                        if (!hasReadTerms || !hasReadPrivacy) {
                          setTermsActiveTab(!hasReadTerms ? 'terms' : 'privacy');
                          if (!hasReadTerms) setHasReadTerms(true);
                          else setHasReadPrivacy(true);
                          setTermsModalOpen(true);
                          toast.info('Please review both Terms of Service & Privacy Policy to agree.');
                          return;
                        }
                        setAgreeTerms(e.target.checked);
                      }}
                      className="terms-checkbox"
                    />
                    <label htmlFor="agree-terms" className="terms-label">
                      I agree to the{' '}
                      <button
                        type="button"
                        className="terms-link-btn"
                        onClick={() => {
                          setTermsActiveTab('terms');
                          setHasReadTerms(true);
                          setTermsModalOpen(true);
                        }}
                      >
                        Terms of Service
                      </button>{' '}
                      &{' '}
                      <button
                        type="button"
                        className="terms-link-btn"
                        onClick={() => {
                          setTermsActiveTab('privacy');
                          setHasReadPrivacy(true);
                          setTermsModalOpen(true);
                        }}
                      >
                        Privacy Policy
                      </button>
                    </label>
                  </div>

                  <button type="submit" className="submit-btn" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending OTP...' : 'Create Account'}
                  </button>

                  <p className="signin-footer">
                    Already have an account?{' '}
                    <Link to="/signin" className="signin-link">
                      Sign in
                    </Link>
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {termsModalOpen && (
        <div
          className="terms-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setTermsModalOpen(false)}
        >
          <div className="terms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="terms-modal-header">
              <div>
                <h3 className="terms-modal-title">Terms & Privacy Policy</h3>
                <p className="terms-modal-subtitle">
                  Please review both conditions to activate agreement
                </p>
              </div>
              <button
                type="button"
                className="terms-modal-close-btn"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            <div className="terms-modal-tabs">
              <button
                type="button"
                className={`terms-modal-tab-btn ${termsActiveTab === 'terms' ? 'active' : ''}`}
                onClick={() => {
                  setTermsActiveTab('terms');
                  setHasReadTerms(true);
                }}
              >
                Terms of Service
                {hasReadTerms && <span className="terms-tab-read-chip">✓ Read</span>}
              </button>
              <button
                type="button"
                className={`terms-modal-tab-btn ${termsActiveTab === 'privacy' ? 'active' : ''}`}
                onClick={() => {
                  setTermsActiveTab('privacy');
                  setHasReadPrivacy(true);
                }}
              >
                Privacy Policy
                {hasReadPrivacy && <span className="terms-tab-read-chip">✓ Read</span>}
              </button>
            </div>

            <div className="terms-modal-body">
              {termsActiveTab === 'terms' ? (
                <>
                  {termsSections.map((sec) => (
                    <div key={sec.title} className="terms-modal-section">
                      <h4>{sec.title}</h4>
                      <p>{sec.content}</p>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {privacySections.map((sec) => (
                    <div key={sec.title} className="terms-modal-section">
                      <h4>{sec.title}</h4>
                      <p>{sec.content}</p>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="terms-modal-footer">
              <div className="terms-read-progress">
                {hasReadTerms && hasReadPrivacy ? (
                  <span>✓ Both conditions reviewed</span>
                ) : (
                  <span>Reviewed: {hasReadTerms || hasReadPrivacy ? '1 of 2' : '0 of 2'}</span>
                )}
              </div>

              {hasReadTerms && hasReadPrivacy ? (
                <button
                  type="button"
                  className="terms-agree-confirm-btn"
                  onClick={() => {
                    setAgreeTerms(true);
                    setTermsModalOpen(false);
                    toast.success('Terms & Privacy Policy accepted!');
                  }}
                >
                  I Agree & Accept Both ✓
                </button>
              ) : (
                <button
                  type="button"
                  className="terms-agree-confirm-btn"
                  onClick={() => {
                    if (termsActiveTab === 'terms') {
                      setTermsActiveTab('privacy');
                      setHasReadPrivacy(true);
                    } else {
                      setTermsActiveTab('terms');
                      setHasReadTerms(true);
                    }
                  }}
                >
                  Review {termsActiveTab === 'terms' ? 'Privacy Policy' : 'Terms of Service'} →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Signup;
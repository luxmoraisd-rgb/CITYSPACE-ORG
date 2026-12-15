import { useEffect, useState } from 'react';
import './SettingsModals.css';
import { useSettings } from '../Context/Settingcontext';
import { useNavigate } from 'react-router-dom';
import { FiCheck } from 'react-icons/fi';

const AUTH_KEY = 'cityspace_user';

/* ── Reusable shell ────────────────────────────────────────── */
function ModalShell({ title, onClose, children }) {
  return (
    <div className="sp-modal-overlay" onClick={onClose}>
      <div className="sp-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-handle" />
        <h3 className="sp-modal-title">{title}</h3>
        {children}
      </div>
    </div>
  );
}

/* ── Option list helper ────────────────────────────────────── */
function OptionList({ options, selected, onSelect, onClose }) {
  return (
    <>
      {options.map((opt) => (
        <div
          key={opt}
          className="sp-modal-option"
          onClick={async () => {
            const shouldClose = await onSelect(opt);
            if (shouldClose !== false) onClose();
          }}
        >
          <span className="sp-modal-option-label">{opt}</span>
          {selected === opt && <FiCheck size={15} className="sp-modal-option-check" />}
        </div>
      ))}
    </>
  );
}

/* ── Individual modals ─────────────────────────────────────── */
function EditProfileModal({ onClose }) {
  const { profile, updateProfile } = useSettings();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
    setPhone(profile.phone);
  }, [profile]);

  const handleSave = async () => {
    setError('');
    setIsSaving(true);
    try {
      await updateProfile({ name, phone });
      onClose();
    } catch (saveError) {
      console.error('Unable to save the profile:', saveError);
      setError(saveError.response?.data?.message || saveError.message || 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalShell title="Edit Profile" onClose={onClose}>
      <input className="sp-modal-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
      <input className="sp-modal-input" value={email} readOnly placeholder="Email" type="email" />
      <input className="sp-modal-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" type="tel" />
      {error && <p className="sp-modal-desc" role="alert" style={{ color: '#d32f2f' }}>{error}</p>}
      <button className="sp-modal-btn" onClick={handleSave} disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save Changes'}
      </button>
    </ModalShell>
  );
}

function ChangePasswordModal({ onClose }) {
  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [conf, setConf] = useState('');
  const [error, setError] = useState('');

  const handleUpdate = () => {
    if (!cur.trim() || !nw.trim() || !conf.trim()) {
      setError('Please fill in all password fields.');
      return;
    }

    if (nw.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    if (nw !== conf) {
      setError('New password and confirm password must match.');
      return;
    }

    setError('');
    onClose();
  };

  return (
    <ModalShell title="Change Password" onClose={onClose}>
      <input className="sp-modal-input" value={cur} onChange={(e) => setCur(e.target.value)} placeholder="Current password" type="password" />
      <input className="sp-modal-input" value={nw} onChange={(e) => setNw(e.target.value)} placeholder="New password" type="password" />
      <input className="sp-modal-input" value={conf} onChange={(e) => setConf(e.target.value)} placeholder="Confirm password" type="password" />
      {error && <p className="sp-modal-desc" style={{ color: '#d32f2f', marginTop: '0.25rem' }}>{error}</p>}
      <button className="sp-modal-btn" onClick={handleUpdate}>Update Password</button>
    </ModalShell>
  );
}

function LogoutModal({ onClose }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem(AUTH_KEY);
    window.dispatchEvent(new Event('auth-change'));
    navigate('/signin');
  };

  return (
    <ModalShell title="Logout" onClose={onClose}>
      <p className="sp-modal-desc">Are you sure you want to log out?</p>
      <button className="sp-modal-btn sp-modal-btn-danger" onClick={handleLogout}>
        Yes, Logout
      </button>
      <button className="sp-modal-btn sp-modal-btn-secondary" onClick={onClose}>Cancel</button>
    </ModalShell>
  );
}

function ChangeLocationModal({ onClose }) {
  const { currentLocation, setCurrentLocation } = useSettings();
  const cities = ['Chennai', 'Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Kolkata'];
  return (
    <ModalShell title="Change Location" onClose={onClose}>
      <OptionList options={cities} selected={currentLocation} onSelect={(c) => setCurrentLocation(c)} onClose={onClose} />
    </ModalShell>
  );
}

function LanguageModal({ onClose }) {
  const { language, setLanguage } = useSettings();
  const [error, setError] = useState('');
  const handleSelect = async (value) => {
    try {
      await setLanguage(value);
      setError('');
      return true;
    } catch (saveError) {
      console.error('Unable to save the selected language:', saveError);
      setError(saveError.response?.data?.message || saveError.message || 'Unable to save your language preference.');
      return false;
    }
  };

  return (
    <ModalShell title="Select Language" onClose={onClose}>
      <OptionList
        options={['English', 'Tamil', 'Hindi', 'Telugu', 'Kannada', 'Malayalam']}
        selected={language}
        onSelect={handleSelect}
        onClose={onClose}
      />
      {error && <p className="sp-modal-desc" role="alert" style={{ color: '#d32f2f' }}>{error}</p>}
    </ModalShell>
  );
}

function ThemeModal({ onClose }) {
  const { theme, setTheme } = useSettings();
  const [error, setError] = useState('');
  const handleSelect = async (value) => {
    try {
      await setTheme(value);
      setError('');
      return true;
    } catch (saveError) {
      console.error('Unable to save the selected theme:', saveError);
      setError(saveError.response?.data?.message || saveError.message || 'Unable to save your theme preference.');
      return false;
    }
  };

  return (
    <ModalShell title="Select Theme" onClose={onClose}>
      <OptionList
        options={['Light', 'Dark', 'System Default']}
        selected={theme}
        onSelect={handleSelect}
        onClose={onClose}
      />
      {error && <p className="sp-modal-desc" role="alert" style={{ color: '#d32f2f' }}>{error}</p>}
    </ModalShell>
  );
}

function DeleteAccountModal({ onClose }) {
  const navigate = useNavigate();
  return (
    <ModalShell title="Delete Account" onClose={onClose}>
      <p className="sp-modal-desc">
        ⚠️ This action is <strong>irreversible</strong>. All your data will be permanently deleted.
      </p>
      <button className="sp-modal-btn sp-modal-btn-danger" onClick={() => navigate('/signin')}>
        Delete my account
      </button>
      <button className="sp-modal-btn sp-modal-btn-secondary" onClick={onClose}>Cancel</button>
    </ModalShell>
  );
}

function ReportIssueModal({ onClose }) {
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!msg.trim()) {
      setError('Please describe the issue before submitting.');
      return;
    }

    setError('');
    onClose();
  };

  return (
    <ModalShell title="Report an Issue" onClose={onClose}>
      <textarea
        className="sp-modal-input"
        rows={4}
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        placeholder="Describe the issue..."
        style={{ resize: 'vertical' }}
      />
      {error && <p className="sp-modal-desc" style={{ color: '#d32f2f', marginTop: '0.25rem' }}>{error}</p>}
      <button className="sp-modal-btn" onClick={handleSubmit}>Submit Report</button>
    </ModalShell>
  );
}

function InfoModal({ title, body, onClose }) {
  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="sp-modal-desc">{body}</p>
      <button className="sp-modal-btn" onClick={onClose}>Close</button>
    </ModalShell>
  );
}

/* ── Info content map ──────────────────────────────────────── */
const INFO_CONTENT = {
  helpCenter:        { title: 'Help Center',                body: 'Browse FAQs, guides, and video tutorials at help.cityspace.in.' },
  contact:           { title: 'Contact Support',            body: 'Email us at support@cityspace.in. Response time: within 24 hours.' },
  aboutApp:          { title: 'About CitySpace',            body: 'CitySpace helps you discover the best local experiences. Version 1.0.0.' },
  terms:             { title: 'Terms & Conditions',         body: 'By using CitySpace you agree to our Terms of Service. Full terms at cityspace.in/terms.' },
  privacy:           { title: 'Privacy Policy',             body: 'We value your privacy. Read our full policy at cityspace.in/privacy.' },
  privacySettings:   { title: 'Privacy Settings',           body: 'Control who can see your activity, bookings, and profile.' },
  dataPermissions:   { title: 'Data Permissions',           body: 'Manage which data CitySpace may access or share with partners.' },
  connectedAccounts: { title: 'Manage Connected Accounts',  body: 'Link or unlink Google, Facebook, or Apple accounts.' },
  myBookings:        { title: 'My Bookings',                body: 'View all upcoming and past bookings from your account.' },
  currentLocation:   { title: 'Current Location',           body: 'Your current location is used to surface nearby events.' },
  locationPerm:      { title: 'Location Permission',        body: 'Enable location in device settings for personalised suggestions.' },
};

/* ── Modal router ──────────────────────────────────────────── */
export default function SettingsModals() {
  const { activeModal, closeModal } = useSettings();

  if (!activeModal) return null;

  if (activeModal === 'editProfile')    return <EditProfileModal    onClose={closeModal} />;
  if (activeModal === 'changePassword') return <ChangePasswordModal onClose={closeModal} />;
  if (activeModal === 'logout')         return <LogoutModal         onClose={closeModal} />;
  if (activeModal === 'changeLocation') return <ChangeLocationModal onClose={closeModal} />;
  if (activeModal === 'language')       return <LanguageModal       onClose={closeModal} />;
  if (activeModal === 'theme')          return <ThemeModal          onClose={closeModal} />;
  if (activeModal === 'deleteAccount')  return <DeleteAccountModal  onClose={closeModal} />;

  const info = INFO_CONTENT[activeModal];
  if (info) return <InfoModal title={info.title} body={info.body} onClose={closeModal} />;

  return null;
}

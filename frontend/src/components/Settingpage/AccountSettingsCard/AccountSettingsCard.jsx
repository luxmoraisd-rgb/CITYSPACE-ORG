import './AccountSettingsCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiShield, FiLock, FiLogOut, FiChevronRight } from 'react-icons/fi';

export default function AccountSettingsCard() {
  const { openModal } = useSettings();

  const rows = [
    { icon: <FiLock size={15} />,        label: 'Change Password',  modal: 'changePassword' },
    { icon: <FiLogOut size={15} />,      label: 'Logout',           modal: 'logout', danger: true },
  ];

  return (
    <div className="sp-card">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-account">
          <FiShield size={18} />
        </span>
        <h2 className="sp-section-title">2. Account Settings</h2>
      </div>

      {rows.map(({ icon, label, modal, danger }) => (
        <div
          key={label}
          className={`sp-row${danger ? ' sp-account-danger-row' : ''}`}
          onClick={() => openModal(modal)}
        >
          <div className="sp-row-left">
            <span className="sp-row-icon">{icon}</span>
            <span className="sp-row-label">{label}</span>
          </div>
          <FiChevronRight size={15} className="sp-chevron" />
        </div>
      ))}
    </div>
  );
}

import { useNavigate } from 'react-router-dom';
import './HelpSupportCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiHeadphones, FiHelpCircle, FiMessageSquare, FiChevronRight } from 'react-icons/fi';

export default function HelpSupportCard() {
  const { openModal } = useSettings();
  const navigate = useNavigate();

  const rows = [
    { icon: <FiHelpCircle size={15} />,    label: 'Help Center',     path: '/help-center' },
    { icon: <FiMessageSquare size={15} />, label: 'Contact Support', path: '/contact-support', isContact: true },
  ];

  const handleRowClick = (item) => {
    if (item.path) {
      navigate(item.path);
    } else if (item.modal) {
      openModal(item.modal);
    }
  };

  return (
    <div className="sp-card">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-help">
          <FiHeadphones size={18} />
        </span>
        <h2 className="sp-section-title">7. Help & Support</h2>
      </div>

      {rows.map(({ icon, label, isContact, isReport, ...item }) => (
        <div key={label} className="sp-row" onClick={() => handleRowClick(item)}>
          <div className="sp-row-left">
            <span className={`sp-row-icon${isContact ? ' sp-help-contact-icon' : isReport ? ' sp-help-report-icon' : ''}`}>
              {icon}
            </span>
            <span className="sp-row-label">{label}</span>
          </div>
          <FiChevronRight size={15} className="sp-chevron" />
        </div>
      ))}
    </div>
  );
}

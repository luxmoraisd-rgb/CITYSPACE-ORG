import { useNavigate } from 'react-router-dom';
import './BookingsPaymentsCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiBookOpen, FiEdit, FiRefreshCw, FiDollarSign, FiChevronRight } from 'react-icons/fi';

export default function BookingsPaymentsCard() {
  const { openModal } = useSettings();
  const navigate = useNavigate();

  const rows = [
    { icon: <FiEdit size={15} />,       label: 'My Bookings',         path: '/my-bookings'    },
    { icon: <FiRefreshCw size={15} />,  label: 'Transaction History', path: '/transaction-history' },
    { icon: <FiDollarSign size={15} />, label: 'Refund details',      path: '/refund-details', isRefund: true },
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
        <span className="sp-section-icon sp-icon-bookings">
          <FiBookOpen size={18} />
        </span>
        <h2 className="sp-section-title">5. Bookings & Payments</h2>
      </div>

      {rows.map((row) => (
        <div key={row.label} className="sp-row" onClick={() => handleRowClick(row)}>
          <div className="sp-row-left">
            <span className="sp-row-icon">{row.icon}</span>
            <span className={`sp-row-label${row.isRefund ? ' sp-refund-label' : ''}`}>
              {row.label}
            </span>
          </div>
          <FiChevronRight size={15} className="sp-chevron" />
        </div>
      ))}
    </div>
  );
}

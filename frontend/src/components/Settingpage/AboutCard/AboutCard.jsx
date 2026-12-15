import { useNavigate } from 'react-router-dom';
import { FiInfo, FiChevronRight } from 'react-icons/fi';

export default function AboutCard() {
  const navigate = useNavigate();

  const rows = [
    { label: 'About CitySpace',    route: '/about-cityspace'                       },
    { label: 'Terms & Conditions', route: '/terms-conditions'                      },
    { label: 'Privacy Policy',     route: '/terms-conditions?page=privacy-policy'  },
  ];

  return (
    <div className="sp-card sp-card-full">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-about">
          <FiInfo size={18} />
        </span>
        <h2 className="sp-section-title">8. About</h2>
      </div>

      {rows.map(({ label, route }) => (
        <div
          key={label}
          className="sp-row"
          onClick={() => route && navigate(route)}
          style={!route ? { cursor: 'default' } : {}}
        >
          <div className="sp-row-left">
            <span className="sp-row-icon"><FiInfo size={15} /></span>
            <span className="sp-row-label">{label}</span>
          </div>
          <div className="sp-row-right">
            {route && <FiChevronRight size={15} className="sp-chevron" />}
          </div>
        </div>
      ))}
    </div>
  );
}

import './PreferencesCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiSliders, FiGlobe, FiSun, FiChevronRight } from 'react-icons/fi';

export default function PreferencesCard() {
  const { language, theme, openModal, preferencesLoading, preferencesError } = useSettings();

  const rows = [
    { icon: <FiGlobe size={15} />, label: 'Language',             value: language, modal: 'language'   },
    { icon: <FiSun size={15} />,   label: 'Theme',                value: theme,    modal: 'theme'      },
  ];

  return (
    <div className="sp-card">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-prefs">
          <FiSliders size={18} />
        </span>
        <h2 className="sp-section-title">4. Preferences</h2>
      </div>

      {rows.map(({ icon, label, value, modal }) => (
        <div
          key={label}
          className="sp-row"
          onClick={() => !preferencesLoading && openModal(modal)}
          aria-disabled={preferencesLoading}
        >
          <div className="sp-row-left">
            <span className="sp-row-icon">{icon}</span>
            <span className="sp-row-label">{label}</span>
          </div>
          <div className="sp-row-right">
            <span className="sp-pref-value">
              {preferencesLoading ? 'Loading…' : value}
            </span>
            <FiChevronRight size={15} className="sp-chevron" />
          </div>
        </div>
      ))}
      {preferencesError && (
        <p className="sp-profile-error" role="alert">{preferencesError}</p>
      )}
    </div>
  );
}

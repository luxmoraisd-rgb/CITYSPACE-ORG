import './Settingspage.css';

import ProfileCard          from '../ProfileCard/ProfileCard';
import AccountSettingsCard  from '../AccountSettingsCard/AccountSettingsCard';
import NotificationsCard    from '../NotificationsCard/NotificationsCard';
import PreferencesCard      from '../PreferencesCard/PreferencesCard';
import BookingsPaymentsCard from '../BookingsPaymentsCard/BookingsPaymentsCard';
import HelpSupportCard      from '../HelpSupportCard/HelpSupportCard';
import AboutCard            from '../AboutCard/AboutCard';
import SettingsModals       from '../SettingsModals/SettingsModals';

export default function SettingsPage() {
  return (
    <div className="sp-wrapper">
      {/* ── 2-column grid ── */}
      <div className="sp-grid">

        {/* Row 1 – Profile (full width) */}
        <ProfileCard />

        {/* Row 2 – Account Settings | Notifications */}
        <AccountSettingsCard />
        <NotificationsCard />

        {/* Row 3 – Preferences | Bookings & Payments */}
        <PreferencesCard />
        <BookingsPaymentsCard />

        {/* Row 4 – Help & Support */}
        <HelpSupportCard />

        {/* Row 5 – About (full width) */}
        <AboutCard />

      </div>

      {/* ── Bottom-sheet modals ── */}
      <SettingsModals />

    </div>
  );
}

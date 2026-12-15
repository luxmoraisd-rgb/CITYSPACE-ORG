import './NotificationsCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiBell, FiCalendar } from 'react-icons/fi';

function Toggle({ id, checked, onChange }) {
  return (
    <label className="sp-toggle" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={onChange} />
      <span className="sp-toggle-slider" />
    </label>
  );
}

export default function NotificationsCard() {
  const { bookingUpdates, setBookingUpdates, eventReminders, setEventReminders } = useSettings();

  return (
    <div className="sp-card">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-notif">
          <FiBell size={18} />
        </span>
        <h2 className="sp-section-title">3. Notifications</h2>
      </div>

      <div className="sp-row sp-notif-row">
        <div className="sp-row-left">
          <span className="sp-row-icon"><FiCalendar size={15} /></span>
          <span className="sp-row-label">Booking updates</span>
        </div>
        <Toggle
          id="toggle-booking"
          checked={bookingUpdates}
          onChange={(e) => setBookingUpdates(e.target.checked)}
        />
      </div>

      <div className="sp-row sp-notif-row">
        <div className="sp-row-left">
          <span className="sp-row-icon"><FiCalendar size={15} /></span>
          <span className="sp-row-label">Event reminders</span>
        </div>
        <Toggle
          id="toggle-events"
          checked={eventReminders}
          onChange={(e) => setEventReminders(e.target.checked)}
        />
      </div>
    </div>
  );
}

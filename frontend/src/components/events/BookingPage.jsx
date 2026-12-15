import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BookingData from "./BookingData.json";
import BookingSteps from "./BookingSteps";
import MyCalendar from "./Calendar";
import TimeSlots from "./TimeSlots";
import { getUpcomingDateDisplay } from "../../utils/eventSchedule";
import "./BookingDate&Time.css";

function BookingPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const getSavedBooking = () => {
    try {
      return JSON.parse(sessionStorage.getItem("cityspace_current_booking") || "{}");
    } catch {
      return {};
    }
  };

  const savedBooking = getSavedBooking();
  const experience =
    location.state?.experience ||
    savedBooking.experience || {
      id: 2,
      title: "Dandiya Raas Utsav 2.0 | Gurugram",
      name: "Dandiya Raas Utsav 2.0 | Gurugram",
      category: "Garba & Dandiya",
      price: "₹799 onwards",
      priceValue: 799,
      location: "M3M 65th Avenue, Sector 65, Gurugram",
      date: getUpcomingDateDisplay(1),
      time: "7:00 PM",
    };

  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedTime, setSelectedTime] = useState(
    location.state?.bookingTime || savedBooking.bookingTime || ""
  );

  const canContinue = Boolean(selectedDate && selectedTime);

  const handleContinue = () => {
    if (!canContinue) return;
    const formattedDate = selectedDate.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const payload = {
      ...savedBooking,
      experience,
      bookingDate: formattedDate,
      bookingTime: selectedTime,
    };
    sessionStorage.setItem("cityspace_current_booking", JSON.stringify(payload));
    navigate("/summary", { state: payload });
  };

  return (
    <div className="page">
      <main>
        <div className="step-title">02 Date &amp; Time</div>
        <h1>Choose date and time</h1>
        <p className="subtitle">
          {experience?.title || experience?.name || "Choose your experience"}
        </p>
        <div className="booking-card">
          <BookingSteps
            steps={BookingData.bookingSteps}
            currentStep={2}
            setCurrentStep={(stepId) => {
              if (stepId === 4 && canContinue) handleContinue();
            }}
          />
          <div className="date-section">
            <h2>
              {calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h2>
            <MyCalendar
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              calendarMonth={calendarMonth}
              onMonthChange={setCalendarMonth}
            />
            <TimeSlots selectedTime={selectedTime} setSelectedTime={setSelectedTime} />
            <button
              className="continue-btn"
              type="button"
              disabled={!canContinue}
              onClick={handleContinue}
            >
              Continue
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default BookingPage;

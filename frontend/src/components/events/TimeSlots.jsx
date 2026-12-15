function TimeSlots({ selectedTime, setSelectedTime }) {
  const times = [
    "06:00 AM - 07:00 AM",
    "07:00 AM - 08:00 AM",
    "12:00 PM - 01:00 PM",
    "04:00 PM - 05:00 PM",
    "06:00 PM - 07:00 PM",
    "07:30 PM - 08:30 PM",
    "09:00 PM - 10:00 PM",
  ];

  return (
    <div className="time-section">
      <h3>Available time slots</h3>
      <div className="time-slots" style={{ flexWrap: "wrap", gap: "10px" }}>
        {times.map((time) => (
          <button
            key={time}
            type="button"
            className={selectedTime === time ? "selected-time" : ""}
            onClick={() => setSelectedTime(selectedTime === time ? "" : time)}
          >
            {time}
          </button>
        ))}
      </div>
    </div>
  );
}

export default TimeSlots;

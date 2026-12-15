export const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const trimmed = String(timeStr).trim()
    .replace(/^(opens\s+at|from)\s+/i, '')
    .replace(/\s+(onwards|open)$/i, '')
    .trim();

  // Match 12-hour format like "12:30 PM" or "7 PM" or "11 PM"
  const amPmMatch = trimmed.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(AM|PM)$/i);
  if (amPmMatch) {
    let [, hourText, minuteText, meridiem] = amPmMatch;
    let hours = Number(hourText);
    const minutes = Number(minuteText || 0);
    if (hours < 1 || hours > 12 || minutes > 59) return null;

    if (meridiem.toUpperCase() === "PM" && hours !== 12) hours += 12;
    if (meridiem.toUpperCase() === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  // Match 24-hour SQL time format like "19:00" or "19:00:00"
  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (h24Match) {
    const hours = Number(h24Match[1]);
    const minutes = Number(h24Match[2]);
    if (hours < 0 || hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  return null;
};

export const formatSlotTimeLabel = (timeStr) => {
  if (!timeStr) return "";
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return String(timeStr).trim();
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${meridiem}`;
};

const getChennaiMinutes = (date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const hours = Number(parts.find((part) => part.type === "hour")?.value);
  const minutes = Number(parts.find((part) => part.type === "minute")?.value);
  return hours * 60 + minutes;
};

export const isDiningOpen = (hours, date = new Date()) => {
  if (typeof hours !== "string" || !hours.trim()) return true;

  const shifts = hours.split(",");
  const parsedShifts = shifts
    .map((shift) => {
      const parts = shift.split(/[-–—]|\bto\b/i).map((part) => part.trim());
      const startMinutes = parseTimeToMinutes(parts[0]);
      if (startMinutes === null) return null;
      // If end time is provided, parse it; otherwise default to a standard 3-hour duration from start
      const endMinutes = parts[1] ? parseTimeToMinutes(parts[1]) : (startMinutes + 3 * 60) % (24 * 60);
      return { startMinutes, endMinutes };
    })
    .filter(Boolean);

  if (parsedShifts.length === 0) return true;

  const currentMinutes = getChennaiMinutes(date);
  return parsedShifts.some(({ startMinutes, endMinutes }) => {
    const adjustedEnd = endMinutes <= startMinutes ? endMinutes + 24 * 60 : endMinutes;
    return (
      (currentMinutes >= startMinutes && currentMinutes < adjustedEnd) ||
      (currentMinutes + 24 * 60 >= startMinutes && currentMinutes + 24 * 60 < adjustedEnd)
    );
  });
};

export const getDiningOpeningTimeLabel = (hours, date = new Date()) => {
  if (typeof hours !== "string" || !hours.trim()) return "";

  const shifts = hours.split(",");
  const parsedShifts = shifts
    .map((shift) => {
      const parts = shift.split(/[-–—]|\bto\b/i).map((part) => part.trim());
      const startText = parts[0];
      const endText = parts[1];
      const startMinutes = parseTimeToMinutes(startText);
      const endMinutes = endText ? parseTimeToMinutes(endText) : null;
      return { startText, startMinutes, endText, endMinutes };
    })
    .filter((s) => s.startMinutes !== null);

  if (parsedShifts.length === 0) {
    const singleMin = parseTimeToMinutes(hours);
    if (singleMin !== null) return formatSlotTimeLabel(hours);
    return hours.trim();
  }

  const currentMinutes = getChennaiMinutes(date);

  // Upcoming shift today
  const upcomingShift = parsedShifts.find((s) => s.startMinutes > currentMinutes);
  if (upcomingShift) {
    return formatSlotTimeLabel(upcomingShift.startText);
  }

  // Next opening (e.g. tomorrow)
  return formatSlotTimeLabel(parsedShifts[0].startText);
};

export const generateDiningTimeSlots = (eventTimeStr) => {
  const defaultSlots = [
    { slotId: 'SLT-1130', slotStartTime: '11:30 AM', availableTables: 4, available: true },
    { slotId: 'SLT-1230', slotStartTime: '12:30 PM', availableTables: 4, available: true },
    { slotId: 'SLT-1330', slotStartTime: '01:30 PM', availableTables: 4, available: true },
    { slotId: 'SLT-1430', slotStartTime: '02:30 PM', availableTables: 3, available: true },
    { slotId: 'SLT-1530', slotStartTime: '03:30 PM', availableTables: 4, available: true },
    { slotId: 'SLT-1830', slotStartTime: '06:30 PM', availableTables: 5, available: true },
    { slotId: 'SLT-1930', slotStartTime: '07:30 PM', availableTables: 4, available: true },
    { slotId: 'SLT-2030', slotStartTime: '08:30 PM', availableTables: 4, available: true },
    { slotId: 'SLT-2130', slotStartTime: '09:30 PM', availableTables: 3, available: true },
    { slotId: 'SLT-2230', slotStartTime: '10:30 PM', availableTables: 2, available: true },
  ];

  if (!eventTimeStr || typeof eventTimeStr !== 'string' || !eventTimeStr.trim()) {
    return defaultSlots;
  }

  const parts = eventTimeStr.split(/[-–—]|\bto\b/i).map((p) => p.trim());
  const startMin = parseTimeToMinutes(parts[0]);
  const endMin = parts[1] ? parseTimeToMinutes(parts[1]) : null;

  if (startMin === null || endMin === null) {
    return defaultSlots;
  }

  const adjustedEnd = endMin <= startMin ? endMin + 24 * 60 : endMin;

  const validSlots = defaultSlots.filter((slot) => {
    let slotMin = parseTimeToMinutes(slot.slotStartTime);
    if (slotMin === null) return false;
    if (slotMin < startMin && slotMin + 24 * 60 <= adjustedEnd) {
      slotMin += 24 * 60;
    }
    return slotMin >= startMin && slotMin <= adjustedEnd - 30;
  });

  return validSlots.length > 0 ? validSlots : defaultSlots;
};

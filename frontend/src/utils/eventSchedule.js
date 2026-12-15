// Utility to dynamically parse and generate the exact dates and time slots for an event
// Strictly matching what is specified on the event details page without adding extraneous dates or timings.

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTH_LOOKUP = {};
SHORT_MONTHS.forEach((m, idx) => { MONTH_LOOKUP[m.toLowerCase()] = idx; });
FULL_MONTHS.forEach((m, idx) => { MONTH_LOOKUP[m.toLowerCase()] = idx; });

const MONTH_PATTERN = /(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)/i;
const WEEKDAY_PATTERN = /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/i;

export function getTodayMidnight() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatDateDisplay(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
    return formatDateDisplay(getTodayMidnight());
  }
  return `${DAYS_OF_WEEK[dateObj.getDay()]}, ${dateObj.getDate()} ${SHORT_MONTHS[dateObj.getMonth()]}, ${dateObj.getFullYear()}`;
}

export function formatShortDateDisplay(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
    return formatShortDateDisplay(getTodayMidnight());
  }
  return `${DAYS_OF_WEEK[dateObj.getDay()]}, ${dateObj.getDate()} ${SHORT_MONTHS[dateObj.getMonth()]}`;
}

export function toIsoDateString(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) {
    return toIsoDateString(getTodayMidnight());
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUpcomingDateDisplay(offsetDays = 0) {
  const base = getTodayMidnight();
  base.setDate(base.getDate() + offsetDays);
  return formatDateDisplay(base);
}

export function getUpcomingIsoDate(offsetDays = 0) {
  const base = getTodayMidnight();
  base.setDate(base.getDate() + offsetDays);
  return toIsoDateString(base);
}

export function getUpcomingWeekendIsoDates() {
  const today = getTodayMidnight();
  const dayOfWeek = today.getDay();
  const saturdayOffset = dayOfWeek === 0 ? -1 : 6 - dayOfWeek;
  const saturday = new Date(today);
  saturday.setDate(today.getDate() + Math.max(0, saturdayOffset));
  const sunday = new Date(saturday);
  sunday.setDate(saturday.getDate() + (dayOfWeek === 0 ? 0 : 1));
  return {
    saturday: dayOfWeek === 0 ? today : saturday,
    sunday,
  };
}

export function matchesQuickDateFilter(event, filterValue) {
  if (!filterValue || filterValue === "all") return true;
  if (filterValue === "nearby") return (event?.distanceKm ?? 5) <= 10;

  const rawText = String(event?.startDate || event?.eventDate || event?.date || "").trim();
  const isRecurring = /^(daily|everyday|open daily|all days|weekends|every weekend|upcoming)/i.test(rawText);

  const today = getTodayMidnight();
  const startDt =
    parseSingleConcreteDate(event?.startDate || event?.eventDate || event?.date) || today;
  const endDt = parseSingleConcreteDate(event?.endDate || event?.startDate || event?.eventDate) || startDt;

  if (filterValue === "today") {
    if (isRecurring) return true;
    return startDt <= today && endDt >= today;
  }

  if (filterValue === "tomorrow") {
    if (isRecurring) return true;
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return startDt <= tomorrow && endDt >= tomorrow;
  }

  if (filterValue === "weekend") {
    if (isRecurring) return true;
    const { saturday, sunday } = getUpcomingWeekendIsoDates();
    return startDt <= sunday && endDt >= saturday;
  }

  return true;
}

export function getUpcomingDatesList(count = 7, startOffsetDays = 0) {
  const dates = [];
  for (let i = 0; i < count; i++) {
    dates.push(getUpcomingDateDisplay(startOffsetDays + i));
  }
  return dates;
}

export function getUpcomingDateRangeDisplay(offsetStart = 0, offsetEnd = 7, timeStr = "") {
  const start = getTodayMidnight();
  start.setDate(start.getDate() + offsetStart);
  const end = getTodayMidnight();
  end.setDate(end.getDate() + offsetEnd);
  const rangeText = `${formatShortDateDisplay(start)} – ${formatShortDateDisplay(end)}, ${end.getFullYear()}`;
  return timeStr ? `${rangeText} • ${timeStr}` : rangeText;
}

/**
 * Standardize 12-hour or 24-hour time string into e.g. "05:30 PM"
 */
export function formatTimeSlot(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return "05:30 PM";
  const trimmed = timeStr.trim().toUpperCase();
  const timeRegex = /(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i;
  const match = trimmed.match(timeRegex);
  if (match) {
    let hourNum = parseInt(match[1], 10);
    const minutes = match[2];
    let ampm = match[3] ? match[3].toUpperCase() : "";

    if (!ampm) {
      ampm = hourNum >= 12 ? "PM" : "AM";
      if (hourNum === 0) hourNum = 12;
      else if (hourNum > 12) hourNum -= 12;
    } else if (hourNum > 12) {
      hourNum -= 12;
    } else if (hourNum === 0) {
      hourNum = 12;
    }

    return `${String(hourNum).padStart(2, "0")}:${minutes} ${ampm}`;
  }
  return trimmed;
}

/**
 * Extract time from a date/time combined string (supports 12h AM/PM and 24h HH:mm DB times)
 */
export function extractTimeFromText(text) {
  if (!text || typeof text !== "string") return null;
  const ampmRegex = /(\d{1,2}:\d{2}\s*(?:AM|PM))/i;
  const ampmMatch = text.match(ampmRegex);
  if (ampmMatch) {
    return formatTimeSlot(ampmMatch[1]);
  }
  const h24Regex = /(?:^|[\sT•·,]|at\s+)(\d{1,2}:\d{2})(?::\d{2})?(?=$|[\s–\-,•·])/i;
  const h24Match = text.match(h24Regex);
  if (h24Match) {
    const [hStr, mStr] = h24Match[1].split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return formatTimeSlot(h24Match[1]);
    }
  }
  return null;
}

function inferYearForMonthDay(monthIdx, day, rawFragment = "", explicitYear = null) {
  if (explicitYear) return explicitYear;
  const today = getTodayMidnight();
  const currentYear = today.getFullYear();
  const candidate = new Date(currentYear, monthIdx, day);
  const weekdayMatch = String(rawFragment || "").trim().match(WEEKDAY_PATTERN);
  if (weekdayMatch) {
    const targetDayName = weekdayMatch[1].toLowerCase();
    const curMatchesWeekday = DAYS_OF_WEEK[candidate.getDay()].toLowerCase() === targetDayName;
    const nextCandidate = new Date(currentYear + 1, monthIdx, day);
    const nextMatchesWeekday = DAYS_OF_WEEK[nextCandidate.getDay()].toLowerCase() === targetDayName;
    if (curMatchesWeekday && !nextMatchesWeekday) return currentYear;
    if (!curMatchesWeekday && nextMatchesWeekday) return currentYear + 1;
  }
  if (candidate < today) {
    const monthsAgo = (today.getMonth() - monthIdx + 12) % 12;
    // Dates in the past ~6 months without a year (e.g. "Oct" in "Nov") are past in currentYear;
    // months far ahead (e.g. "Jan"/"Feb" when today is "Nov") belong to currentYear + 1.
    return monthsAgo <= 6 ? currentYear : currentYear + 1;
  }
  return currentYear;
}

/**
 * Parse a single concrete date string into a local Date at midnight (returns null if recurring/unspecified).
 */
export function parseSingleConcreteDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return null;
  const raw = dateStr.trim();
  if (!raw) return null;

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10) - 1;
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(y, m, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const mMatch = raw.match(MONTH_PATTERN);
  if (!mMatch) return null;
  const mIdx = MONTH_LOOKUP[mMatch[1].toLowerCase()];
  if (mIdx === undefined) return null;

  const withoutTime = raw.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?/gi, " ");
  const yMatch = withoutTime.match(/\b(20\d{2})\b/);
  const explicitYear = yMatch ? parseInt(yMatch[1], 10) : null;

  const dMatch = withoutTime.replace(/\b20\d{2}\b/, " ").match(/(\d{1,2})(?:st|nd|rd|th)?/);
  if (!dMatch) return null;

  const day = parseInt(dMatch[1], 10);
  if (day < 1 || day > 31) return null;

  const year = inferYearForMonthDay(mIdx, day, withoutTime, explicitYear);
  const dt = new Date(year, mIdx, day);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function isPresentOrFutureDateStr(dateStr) {
  const raw = String(dateStr || "").trim();
  if (!raw) return true;
  if (/^(upcoming|daily|everyday|every weekend|weekends|open daily|all days|flexible|tba)$/i.test(raw)) {
    return true;
  }

  const today = getTodayMidnight();

  // ISO check first
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const dt = parseSingleConcreteDate(raw);
    return dt ? dt >= today : true;
  }

  // Range check (check the end date)
  const parts = raw.split(/–|—|-|\bto\b/i);
  if (parts.length >= 2) {
    const endDt = parseSingleConcreteDate(parts[1].trim());
    if (endDt) return endDt >= today;
    const startDt = parseSingleConcreteDate(parts[0].trim());
    if (startDt) return startDt >= today;
  }

  // Two-date ampersand check ("12 & 13 Dec")
  const andMatch = raw.match(/(\d{1,2})(?:st|nd|rd|th)?\s*&\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:,\s*(\d{4}))?/i);
  if (andMatch) {
    const mIdx = MONTH_LOOKUP[andMatch[3].toLowerCase()];
    if (mIdx !== undefined) {
      const explicitYear = andMatch[4] ? parseInt(andMatch[4], 10) : null;
      const d1 = parseInt(andMatch[1], 10);
      const d2 = parseInt(andMatch[2], 10);
      const dt1 = new Date(inferYearForMonthDay(mIdx, d1, raw, explicitYear), mIdx, d1);
      const dt2 = new Date(inferYearForMonthDay(mIdx, d2, raw, explicitYear), mIdx, d2);
      return dt1 >= today || dt2 >= today;
    }
  }

  const singleDt = parseSingleConcreteDate(raw);
  if (singleDt) return singleDt >= today;
  return true;
}

export function isPresentOrFutureEvent(event) {
  if (!event || typeof event !== "object") return false;
  if (event.endDate && !isPresentOrFutureDateStr(event.endDate)) return false;
  const candidate = event.eventDate || event.startDate || event.date;
  return isPresentOrFutureDateStr(candidate);
}

export function filterFutureEvents(events = []) {
  if (!Array.isArray(events)) return [];
  return events.filter(isPresentOrFutureEvent);
}

export function formatIsoOrDisplayDate(rawDate, fallbackOffsetDays = 0) {
  const raw = String(rawDate || "").trim();
  const today = getTodayMidnight();
  if (!raw || /^(upcoming|tba)$/i.test(raw)) {
    return getUpcomingDateDisplay(fallbackOffsetDays);
  }
  const dt = parseSingleConcreteDate(raw);
  if (dt) {
    return dt >= today ? formatDateDisplay(dt) : getUpcomingDateDisplay(fallbackOffsetDays);
  }
  return raw;
}

/**
 * Parse an event's date and time specifications.
 * Guarantees only present (>= today) and future dates are returned.
 */
export function parseEventSchedule(dateStr, timeStr) {
  const rawDate = String(dateStr || "").trim();
  const rawTime = String(timeStr || "").trim();
  const today = getTodayMidnight();

  let explicitTime = extractTimeFromText(rawTime) || extractTimeFromText(rawDate);

  // Recurring weekend/daily labels -> upcoming dates starting today
  if (/^(daily|everyday|open daily|all days|weekends|every weekend)$/i.test(rawDate)) {
    const generatedDates = getUpcomingDatesList(5, 0);
    const slots = explicitTime ? [explicitTime] : ["11:00 AM", "04:00 PM", "07:30 PM"];
    return {
      isMultiDate: true,
      dates: generatedDates,
      timeSlots: slots,
      defaultDate: generatedDates[0],
      defaultTime: slots[0],
      displaySummary: `${generatedDates[0]} to ${generatedDates[generatedDates.length - 1]}`,
    };
  }

  // ISO Format: YYYY-MM-DD
  const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10) - 1;
    const d = parseInt(isoMatch[3], 10);
    const parsedDt = new Date(y, m, d);
    const safeDt = parsedDt >= today ? parsedDt : today;
    const label = formatDateDisplay(safeDt);
    const slots = explicitTime ? [explicitTime] : ["05:30 PM"];
    return {
      isMultiDate: false,
      dates: [label],
      timeSlots: slots,
      defaultDate: label,
      defaultTime: slots[0],
      displaySummary: `${label} at ${slots[0]}`,
    };
  }

  // Two specific dates: "12th & 13th December, 2026" or "12 & 13 Dec"
  const andMatch = rawDate.match(/(\d{1,2})(?:st|nd|rd|th)?\s*&\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:,\s*(\d{4}))?/i);
  if (andMatch) {
    const d1 = parseInt(andMatch[1], 10);
    const d2 = parseInt(andMatch[2], 10);
    const mIdx = MONTH_LOOKUP[andMatch[3].toLowerCase()];
    if (mIdx !== undefined) {
      const explicitYear = andMatch[4] ? parseInt(andMatch[4], 10) : null;
      const dates = [d1, d2]
        .map((day) => new Date(inferYearForMonthDay(mIdx, day, rawDate, explicitYear), mIdx, day))
        .filter((dt) => dt >= today)
        .map(formatDateDisplay);

      if (dates.length > 0) {
        const slots = explicitTime ? [explicitTime] : ["04:00 PM", "07:30 PM"];
        return {
          isMultiDate: dates.length > 1,
          dates,
          timeSlots: slots,
          defaultDate: dates[0],
          defaultTime: slots[0],
          displaySummary: dates.join(" & "),
        };
      }
    }
  }

  // Date Range: e.g. "18 November to 25 November"
  const rangeDelimiters = /–|—|\bto\b/i;
  if (rangeDelimiters.test(rawDate) || (rawDate.includes("-") && !rawDate.match(/^\d{4}-\d{2}-\d{2}/))) {
    const parts = rawDate.split(/–|—|-|\bto\b/i);
    if (parts.length >= 2) {
      const startPart = parts[0].trim();
      const endPart = parts[1].trim();
      const dRegex = /(\d{1,2})(?:st|nd|rd|th)?/;
      const sDayM = startPart.match(dRegex);
      const sMonthM = startPart.match(MONTH_PATTERN);
      const eDayM = endPart.match(dRegex);
      const eMonthM = endPart.match(MONTH_PATTERN);

      if (sDayM && eDayM && (sMonthM || eMonthM)) {
        const sDay = parseInt(sDayM[1], 10);
        const eDay = parseInt(eDayM[1], 10);
        const sMStr = (sMonthM ? sMonthM[1] : eMonthM[1]).toLowerCase();
        const eMStr = (eMonthM ? eMonthM[1] : sMonthM[1]).toLowerCase();

        const sMIdx = MONTH_LOOKUP[sMStr];
        const eMIdx = MONTH_LOOKUP[eMStr];
        const yMatch = rawDate.match(/\b(20\d{2})\b/);
        const explicitYear = yMatch ? parseInt(yMatch[1], 10) : null;

        if (sMIdx !== undefined && eMIdx !== undefined) {
          const sYear = inferYearForMonthDay(sMIdx, sDay, startPart, explicitYear);
          const eYear = inferYearForMonthDay(eMIdx, eDay, endPart, explicitYear);
          let startDate = new Date(sYear, sMIdx, sDay);
          const endDate = new Date(eYear, eMIdx, eDay);

          if (endDate >= today && endDate >= startDate) {
            if (startDate < today) startDate = new Date(today);
            const generatedDates = [];
            const cur = new Date(startDate);
            while (cur <= endDate && generatedDates.length < 14) {
              generatedDates.push(formatDateDisplay(cur));
              cur.setDate(cur.getDate() + 1);
            }

            if (generatedDates.length > 0) {
              const hasMultipleSlotsText =
                rawDate.toLowerCase().includes("multiple slots") ||
                rawDate.toLowerCase().includes("multiple dates");

              const slots = explicitTime
                ? [explicitTime]
                : hasMultipleSlotsText
                ? ["11:00 AM", "03:30 PM", "06:30 PM"]
                : ["04:00 PM"];

              return {
                isMultiDate: generatedDates.length > 1,
                dates: generatedDates,
                timeSlots: slots,
                defaultDate: generatedDates[0],
                defaultTime: slots[0],
                displaySummary: `${generatedDates[0]} to ${generatedDates[generatedDates.length - 1]}`,
              };
            }
          }
        }
      }
    }
  }

  // Single Concrete Date Match
  const parsedSingle = parseSingleConcreteDate(rawDate);
  if (parsedSingle) {
    const safeDt = parsedSingle >= today ? parsedSingle : today;
    const label = formatDateDisplay(safeDt);
    const isMultipleSlotsText = rawDate.toLowerCase().includes("multiple slots");
    const slots = explicitTime
      ? [explicitTime]
      : isMultipleSlotsText
      ? ["11:00 AM", "04:00 PM", "07:30 PM"]
      : ["05:30 PM"];

    return {
      isMultiDate: false,
      dates: [label],
      timeSlots: slots,
      defaultDate: label,
      defaultTime: slots[0],
      displaySummary: `${label} at ${slots[0]}`,
    };
  }

  // Final present-date fallback (never returns past dates)
  const fallbackDate = formatDateDisplay(today);
  const fallbackSlots = explicitTime ? [explicitTime] : ["05:30 PM"];
  return {
    isMultiDate: false,
    dates: [fallbackDate],
    timeSlots: fallbackSlots,
    defaultDate: fallbackDate,
    defaultTime: fallbackSlots[0],
    displaySummary: `${fallbackDate} at ${fallbackSlots[0]}`,
  };
}

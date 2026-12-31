import { parseSingleConcreteDate } from "./eventSchedule.js";

const parseSlotStartMinutes = (startTime) => {
  if (typeof startTime === "number" && Number.isFinite(startTime)) {
    return ((Math.round(startTime * 60) % 1440) + 1440) % 1440;
  }

  const match = String(startTime || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3]?.toUpperCase();
  if (minute > 59) return null;

  if (period) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (period === "PM" ? 12 : 0);
  } else if (hour > 23) {
    return null;
  }

  return hour * 60 + minute;
};

const parseLocalDate = (dateValue) => {
  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime())
      ? null
      : new Date(dateValue.getFullYear(), dateValue.getMonth(), dateValue.getDate());
  }

  if (Array.isArray(dateValue) && dateValue.length >= 3) {
    return new Date(Number(dateValue[0]), Number(dateValue[1]) - 1, Number(dateValue[2]));
  }

  const rawDate = String(dateValue || "").trim();
  if (/^today$/i.test(rawDate)) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (/^tomorrow$/i.test(rawDate)) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
  }
  const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  return parseSingleConcreteDate(rawDate);
};

export const isSlotStartPast = (startTime, dateValue, nowMs = Date.now()) => {
  const date = parseLocalDate(dateValue);
  const startMinutes = parseSlotStartMinutes(startTime);
  if (!date || Number.isNaN(date.getTime()) || startMinutes == null) return false;

  const startAt = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    Math.floor(startMinutes / 60),
    startMinutes % 60
  );
  return startAt.getTime() <= nowMs;
};

export const isPlayBookingSlotPast = (dateValue, timeValue, nowMs = Date.now()) => {
  const timeMatch = String(timeValue || "").match(/(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)/i);
  return timeMatch ? isSlotStartPast(timeMatch[1].trim(), dateValue, nowMs) : false;
};

package app.util;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Component;

import app.entity.Event;
import app.entity.TimeSlot;
import app.exception.InvalidBookingDateException;
import app.exception.InvalidGuestCountException;
import app.exception.SlotExpiredException;
import app.exception.SlotNotAvailableException;
import app.exception.VendorNotAvailableException;

@Component
public class DiningBookingValidator {

    public void validateGuestCount(int numberOfGuests) {
        if (numberOfGuests <= 0) {
            throw new InvalidGuestCountException(
                    "Number of guests must be greater than 0");
        }
    }

    public void validateVendor(Event event) {
        if (event == null || event.getVendorId() == null) {
            throw new VendorNotAvailableException(
                    "Vendor is not available for this dining event");
        }
    }

    public void validateSlot(TimeSlot slot) {
        if (slot == null) {
            throw new SlotNotAvailableException(
                    "Selected time slot is not available");
        }
    }

    public void validateBookingDate(
            String bookingDate,
            TimeSlot slot) {

        LocalDate date;

        try {
            date = LocalDate.parse(bookingDate);
        } catch (DateTimeParseException | NullPointerException e) {
            throw new InvalidBookingDateException(
                    "Invalid booking date. Expected format: yyyy-MM-dd");
        }

        ZoneId zoneId = ZoneId.of("Asia/Kolkata");
        LocalDateTime now = LocalDateTime.now(zoneId);

        if (date.isBefore(now.toLocalDate())) {
            throw new InvalidBookingDateException(
                    "Booking date cannot be in the past");
        }

        if (slot != null
                && slot.getSlotDate() != null
                && !slot.getSlotDate().isBlank()
                && !slot.getSlotDate().trim().equals(date.toString())) {
            throw new SlotNotAvailableException(
                    "Selected time slot is not available on " + date);
        }

        // Check slot start time only for today's booking date
        if (date.equals(now.toLocalDate()) && slot != null) {

            LocalTime slotStartTime = parseSlotTime(slot.getSlotStartTime());
            if (slotStartTime == null) {
                throw new SlotNotAvailableException(
                        "Invalid time slot start time");
            }
            LocalTime slotEndTime = parseSlotTime(slot.getSlotEndTime());
            LocalTime checkTime = (slotEndTime != null && slotEndTime.isAfter(slotStartTime))
                    ? slotEndTime
                    : slotStartTime;

            LocalDateTime slotCheckDateTime =
                    LocalDateTime.of(date, checkTime);

            if (!now.isBefore(slotCheckDateTime)) {
                throw new SlotExpiredException(
                        "Selected time slot has already started");
            }
        }
    }

    private static final List<DateTimeFormatter> SLOT_TIME_FORMATTERS = List.of(
            DateTimeFormatter.ISO_LOCAL_TIME,
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("h:mm a").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("hh:mm a").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("H:mm").toFormatter(Locale.ENGLISH)
    );

    private LocalTime parseSlotTime(String rawTime) {
        if (rawTime == null || rawTime.isBlank()) {
            return null;
        }
        String normalized = rawTime.trim();
        for (DateTimeFormatter formatter : SLOT_TIME_FORMATTERS) {
            try {
                return LocalTime.parse(normalized, formatter);
            } catch (DateTimeParseException ignored) {
                // Try next supported database time format
            }
        }
        return null;
    }
}



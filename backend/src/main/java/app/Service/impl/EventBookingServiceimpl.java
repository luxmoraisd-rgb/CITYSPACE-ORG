package app.Service.impl;

import app.Service.EventBookingService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.EventBookingDao;
import app.entity.Event;
import app.entity.EventBooking;

@Service
public class EventBookingServiceimpl implements EventBookingService {
    private static final List<DateTimeFormatter> FULL_DATE_FORMATTERS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("EEE, MMM d, yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("EEEE, MMM d, yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("MMM d, yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("d MMM yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("dd-MM-yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("dd/MM/yyyy").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("yyyy/MM/dd").toFormatter(Locale.ENGLISH)
    );

    private static final List<DateTimeFormatter> MONTH_DAY_FORMATTERS = List.of(
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("EEE, MMM d").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("MMM d").toFormatter(Locale.ENGLISH),
            new DateTimeFormatterBuilder().parseCaseInsensitive().appendPattern("d MMM").toFormatter(Locale.ENGLISH)
    );

    private final EventBookingDao bookingDao;

    public EventBookingServiceimpl(EventBookingDao bookingDao) {
        this.bookingDao = bookingDao;
    }

    public List<EventBooking> getByUser(String userId) { return bookingDao.getByUser(userId); }
    public List<EventBooking> getByVendor(String vendorId) { return bookingDao.getByVendor(vendorId); }
    public List<EventBooking> getByEvent(String eventId) { return bookingDao.getByEvent(eventId); }
    public List<EventBooking> getAll() { return bookingDao.getAll(); }
    public List<EventBooking> getByStatus(String status) { return bookingDao.getByStatus(status); }
    public EventBooking getById(String bookingId) { return bookingDao.getById(bookingId); }

    @Override
    @Transactional
    public EventBooking create(EventBooking booking) {
        if (booking == null) {
            throw new IllegalArgumentException("Event booking request is required");
        }

        String userId = trimToNull(booking.getUserId());
        if (userId == null) {
            throw new IllegalArgumentException("User ID is required to create an event booking");
        }
        booking.setUserId(userId);

        String eventId = trimToNull(booking.getEventId());
        if (eventId == null) {
            throw new IllegalArgumentException("Event ID is required to create an event booking");
        }
        booking.setEventId(eventId);

        String attendeeName = trimToNull(booking.getAttendeeName());
        if (attendeeName == null) {
            throw new IllegalArgumentException("Attendee name is required");
        }
        booking.setAttendeeName(attendeeName);

        String attendeeEmail = trimToNull(booking.getAttendeeEmail());
        if (attendeeEmail == null || !attendeeEmail.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new IllegalArgumentException("A valid attendee email address is required");
        }
        booking.setAttendeeEmail(attendeeEmail);

        String attendeePhone = normalizeIndianMobile(booking.getAttendeePhone());
        booking.setAttendeePhone(attendeePhone);

        Integer ticketCount = booking.getNumberOfTickets();
        if (ticketCount == null || ticketCount < 1) {
            throw new IllegalArgumentException("Number of tickets must be at least 1");
        }

        BigDecimal amount = booking.getAmount();
        if (amount == null) {
            amount = BigDecimal.ZERO;
            booking.setAmount(amount);
        } else if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Booking amount cannot be negative");
        }

        Event event = bookingDao.findEventById(eventId);
        if (event == null) {
            throw new IllegalArgumentException("Event not found: " + eventId);
        }

        String eventStatus = trimToNull(event.getEventStatus());
        if ("DELETED".equalsIgnoreCase(eventStatus) || "CANCELLED".equalsIgnoreCase(eventStatus)) {
            throw new IllegalStateException("This event is no longer open for booking");
        }

        String eventVendorId = trimToNull(event.getVendorId());
        if (eventVendorId != null) {
            booking.setVendorId(eventVendorId);
        } else {
            String requestedVendorId = trimToNull(booking.getVendorId());
            booking.setVendorId(requestedVendorId != null ? requestedVendorId : "VND001");
        }

        LocalDate resolvedDate = resolveBookingDate(booking.getBookingDate(), event.getEventDate());
        booking.setBookingDate(resolvedDate.toString());

        String normalizedMethod = normalizePaymentMethod(booking.getPaymentMethod());
        booking.setPaymentMethod(normalizedMethod);

        if ("PAY_AT_VENUE".equals(normalizedMethod) || amount.compareTo(BigDecimal.ZERO) == 0) {
            booking.setStatus("CONFIRMED");
        } else {
            // Online paid bookings stay PENDING until Razorpay verification succeeds.
            booking.setStatus("PENDING");
        }

        String ticketCategoryId = trimToNull(booking.getTicketCategoryId());
        booking.setTicketCategoryId(ticketCategoryId);
        if (ticketCategoryId != null && bookingDao.existsTicketCategory(ticketCategoryId, eventId)) {
            boolean reservedTier = bookingDao.reserveTicketCategoryCapacity(ticketCategoryId, eventId, ticketCount);
            if (!reservedTier) {
                throw new IllegalStateException("Not enough tickets remaining for the selected ticket category");
            }
        }

        String slotId = trimToNull(booking.getSlotId());
        booking.setSlotId(slotId);
        if (slotId != null && bookingDao.existsEventSlot(slotId, eventId)) {
            boolean reservedSlot = bookingDao.reserveSlotCapacity(slotId, eventId, ticketCount);
            if (!reservedSlot) {
                throw new IllegalStateException("Not enough capacity remaining for the selected event slot");
            }
        }

        String bookingId = bookingDao.create(booking);
        booking.setBookingId(bookingId);
        return booking;
    }

    @Override
    @Transactional
    public String cancel(String bookingId) {
        String normalizedId = trimToNull(bookingId);
        if (normalizedId == null) {
            throw new IllegalArgumentException("Booking ID is required");
        }

        EventBooking existing = bookingDao.getById(normalizedId);
        if (existing == null) {
            throw new IllegalArgumentException("Booking not found: " + normalizedId);
        }

        if ("CANCELLED".equalsIgnoreCase(existing.getStatus())) {
            return normalizedId;
        }

        String result = bookingDao.cancel(normalizedId);
        if (!"Booking not found".equals(result)) {
            int tickets = existing.getNumberOfTickets() != null && existing.getNumberOfTickets() > 0
                    ? existing.getNumberOfTickets()
                    : 1;
            String eventId = trimToNull(existing.getEventId());
            if (eventId != null) {
                String ticketCategoryId = trimToNull(existing.getTicketCategoryId());
                if (ticketCategoryId != null && bookingDao.existsTicketCategory(ticketCategoryId, eventId)) {
                    bookingDao.releaseTicketCategoryCapacity(ticketCategoryId, eventId, tickets);
                }
                String slotId = trimToNull(existing.getSlotId());
                if (slotId != null && bookingDao.existsEventSlot(slotId, eventId)) {
                    bookingDao.releaseSlotCapacity(slotId, eventId, tickets);
                }
            }
        }
        return result;
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String normalizeIndianMobile(String rawPhone) {
        String phone = rawPhone == null ? "" : rawPhone.replaceAll("\\D", "");
        if (phone.startsWith("91") && phone.length() == 12) {
            phone = phone.substring(2);
        } else if (phone.startsWith("0") && phone.length() == 11) {
            phone = phone.substring(1);
        }
        if (!phone.matches("[6-9]\\d{9}")) {
            throw new IllegalArgumentException("A valid 10-digit Indian mobile number is required");
        }
        return phone;
    }

    private static String normalizePaymentMethod(String rawMethod) {
        if (rawMethod == null || rawMethod.isBlank()) {
            return "UPI";
        }
        String upper = rawMethod.trim().toUpperCase(Locale.ENGLISH);
        if ("COD".equals(upper) || upper.contains("VENUE")) {
            return "PAY_AT_VENUE";
        }
        if (upper.contains("CARD")) {
            return "CARD";
        }
        if (upper.contains("NET")) {
            return "NETBANKING";
        }
        if (upper.contains("UPI") || upper.contains("GPAY") || upper.contains("PHONEPE") || upper.contains("PAYTM")) {
            return "UPI";
        }
        if (upper.contains("RAZORPAY")) {
            return "RAZORPAY";
        }
        return upper;
    }

    private static LocalDate resolveBookingDate(String requestedDate, String eventDate) {
        LocalDate parsed = tryParseDate(requestedDate);
        if (parsed != null) {
            return parsed;
        }
        LocalDate parsedEventDate = tryParseDate(eventDate);
        if (parsedEventDate != null) {
            return parsedEventDate;
        }
        return LocalDate.now();
    }

    private static LocalDate tryParseDate(String rawDate) {
        String text = trimToNull(rawDate);
        if (text == null) {
            return null;
        }
        if ("today".equalsIgnoreCase(text)) {
            return LocalDate.now();
        }
        if ("tomorrow".equalsIgnoreCase(text)) {
            return LocalDate.now().plusDays(1);
        }
        if (text.length() >= 10 && text.substring(0, 10).matches("\\d{4}-\\d{2}-\\d{2}")) {
            try {
                return LocalDate.parse(text.substring(0, 10));
            } catch (DateTimeParseException ignored) {
                // Fall through to general formatters
            }
        }
        String datePart = text.split("\\|")[0].split("•")[0].trim();
        for (DateTimeFormatter formatter : FULL_DATE_FORMATTERS) {
            try {
                return LocalDate.parse(datePart, formatter);
            } catch (DateTimeParseException ignored) {
                // Try next formatter
            }
        }
        int currentYear = LocalDate.now().getYear();
        for (DateTimeFormatter formatter : MONTH_DAY_FORMATTERS) {
            try {
                MonthDay md = MonthDay.parse(datePart, formatter);
                return md.atYear(currentYear);
            } catch (DateTimeParseException ignored) {
                // Try next formatter
            }
        }
        return null;
    }
}

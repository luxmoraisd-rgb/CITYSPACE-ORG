package app.dao.impl;

import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import app.dao.EventBookingDao;
import app.entity.Event;
import app.entity.EventBooking;

@Repository
public class EventBookingDaoimpl implements EventBookingDao {
    private static final String SQL_GET_EVENT_BY_ID =
            "SELECT id, vendor_id, event_name, event_date, event_location, event_status, event_price, category_name FROM event WHERE id = ?";
    private static final String SQL_EXISTS_TICKET_CATEGORY =
            "SELECT COUNT(*) FROM event_ticket_category WHERE ticket_category_id = ? AND event_id = ? AND COALESCE(status, 'ACTIVE') <> 'DELETED'";
    private static final String SQL_RESERVE_TICKET_CATEGORY =
            "UPDATE event_ticket_category SET available_capacity = COALESCE(available_capacity, capacity, 0) - ? WHERE ticket_category_id = ? AND event_id = ? AND COALESCE(status, 'ACTIVE') <> 'DELETED' AND COALESCE(available_capacity, capacity, 0) >= ?";
    private static final String SQL_RELEASE_TICKET_CATEGORY =
            "UPDATE event_ticket_category SET available_capacity = LEAST(COALESCE(capacity, COALESCE(available_capacity, 0) + ?), COALESCE(available_capacity, 0) + ?) WHERE ticket_category_id = ? AND event_id = ?";
    private static final String SQL_EXISTS_EVENT_SLOT =
            "SELECT COUNT(*) FROM event_slot WHERE slot_id = ? AND event_id = ? AND (available_capacity IS NOT NULL OR total_capacity IS NOT NULL) AND UPPER(COALESCE(status, 'ACTIVE')) NOT IN ('DELETED', 'CANCELLED')";
    private static final String SQL_RESERVE_EVENT_SLOT =
            "UPDATE event_slot SET available_capacity = COALESCE(available_capacity, total_capacity, 0) - ? WHERE slot_id = ? AND event_id = ? AND (available_capacity IS NOT NULL OR total_capacity IS NOT NULL) AND UPPER(COALESCE(status, 'ACTIVE')) NOT IN ('DELETED', 'CANCELLED') AND COALESCE(available_capacity, total_capacity, 0) >= ?";
    private static final String SQL_RELEASE_EVENT_SLOT =
            "UPDATE event_slot SET available_capacity = LEAST(COALESCE(total_capacity, COALESCE(available_capacity, 0) + ?), COALESCE(available_capacity, 0) + ?) WHERE slot_id = ? AND event_id = ?";

    private final JdbcTemplate jdbcTemplate;

    public EventBookingDaoimpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Value("${booking.getBookingsByUser}") private String getByUserQuery;
    @Value("${booking.getBookingsByVendor}") private String getByVendorQuery;
    @Value("${booking.getBookingById}") private String getByIdQuery;
    @Value("${booking.getBookingsByEvent}") private String getByEventQuery;
    @Value("${booking.getAllBookings}") private String getAllQuery;
    @Value("${booking.create}") private String createQuery;
    @Value("${booking.cancel}") private String cancelQuery;
    @Value("${booking.getByStatus}") private String getByStatusQuery;

    private static Set<String> extractColumns(ResultSet rs) throws SQLException {
        ResultSetMetaData metaData = rs.getMetaData();
        Set<String> cols = new HashSet<>();
        if (metaData != null) {
            int count = metaData.getColumnCount();
            for (int i = 1; i <= count; i++) {
                String label = metaData.getColumnLabel(i);
                if (label != null && !label.isBlank()) {
                    cols.add(label.toLowerCase());
                }
                String name = metaData.getColumnName(i);
                if (name != null && !name.isBlank()) {
                    cols.add(name.toLowerCase());
                }
            }
        }
        return cols;
    }

    private static String firstNonBlankColumn(ResultSet rs, Set<String> cols, String... names) throws SQLException {
        for (String name : names) {
            if (cols.isEmpty() || cols.contains(name.toLowerCase())) {
                try {
                    String val = rs.getString(name);
                    if (val != null && !val.isBlank()) {
                        return val;
                    }
                } catch (SQLException ignored) {
                    // Fall through to next column alias
                }
            }
        }
        return null;
    }

    private final RowMapper<EventBooking> mapper = new RowMapper<>() {
        @Override
        public EventBooking mapRow(ResultSet rs, int rowNum) throws SQLException {
            Set<String> cols = extractColumns(rs);
            EventBooking booking = new EventBooking();
            booking.setBookingId(firstNonBlankColumn(rs, cols, "booking_id"));
            booking.setUserId(firstNonBlankColumn(rs, cols, "user_id"));
            booking.setVendorId(firstNonBlankColumn(rs, cols, "resolved_vendor_id", "vendor_id"));
            booking.setEventId(firstNonBlankColumn(rs, cols, "id", "event_id"));
            booking.setBookingDate(firstNonBlankColumn(rs, cols, "booking_date"));
            booking.setSlotId(firstNonBlankColumn(rs, cols, "slot_id"));
            booking.setSlotTime(firstNonBlankColumn(rs, cols, "slot_time"));
            booking.setTicketCategoryId(firstNonBlankColumn(rs, cols, "ticket_category_id"));
            booking.setTicketTier(firstNonBlankColumn(rs, cols, "ticket_tier"));

            for (String countCol : new String[] { "number_of_guests", "number_of_tickets" }) {
                if (cols.isEmpty() || cols.contains(countCol)) {
                    try {
                        Number val = (Number) rs.getObject(countCol);
                        if (val != null) {
                            booking.setNumberOfTickets(val.intValue());
                            break;
                        }
                    } catch (SQLException ignored) {
                        // Try legacy column
                    }
                }
            }

            for (String amtCol : new String[] { "total_amount", "amount" }) {
                if (cols.isEmpty() || cols.contains(amtCol)) {
                    try {
                        if (rs.getBigDecimal(amtCol) != null) {
                            booking.setAmount(rs.getBigDecimal(amtCol));
                            break;
                        }
                    } catch (SQLException ignored) {
                        // Try legacy column
                    }
                }
            }

            booking.setStatus(firstNonBlankColumn(rs, cols, "booking_status", "status"));
            booking.setAttendeeName(firstNonBlankColumn(rs, cols, "attendee_name"));
            booking.setAttendeeEmail(firstNonBlankColumn(rs, cols, "attendee_email"));
            booking.setAttendeePhone(firstNonBlankColumn(rs, cols, "attendee_phone"));
            booking.setSpecialRequests(firstNonBlankColumn(rs, cols, "special_requests"));
            booking.setPromoCode(firstNonBlankColumn(rs, cols, "promo_code"));
            booking.setPaymentMethod(firstNonBlankColumn(rs, cols, "payment_method"));
            booking.setPaymentApp(firstNonBlankColumn(rs, cols, "payment_app"));
            booking.setUpiId(firstNonBlankColumn(rs, cols, "upi_id"));
            booking.setPaymentStatus(firstNonBlankColumn(rs, cols, "payment_status"));
            booking.setRazorpayOrderId(firstNonBlankColumn(rs, cols, "razorpay_order_id"));
            booking.setRazorpayPaymentId(firstNonBlankColumn(rs, cols, "razorpay_payment_id"));
            booking.setEventName(firstNonBlankColumn(rs, cols, "event_name"));
            booking.setCategoryName(firstNonBlankColumn(rs, cols, "category_name"));
            booking.setEventLocation(firstNonBlankColumn(rs, cols, "event_location"));
            booking.setEventImages(firstNonBlankColumn(rs, cols, "event_images"));
            if (cols.isEmpty() || cols.contains("created_at")) {
                try {
                    Timestamp ts = rs.getTimestamp("created_at");
                    booking.setCreatedAt(ts == null ? null : ts.toString());
                } catch (SQLException ignored) {
                    // Optional timestamp
                }
            }
            return booking;
        }
    };

    private final RowMapper<Event> eventMapper = (rs, rowNum) -> {
        Event event = new Event();
        event.setId(rs.getString("id"));
        event.setVendorId(rs.getString("vendor_id"));
        event.setEventName(rs.getString("event_name"));
        event.setEventDate(rs.getString("event_date"));
        event.setEventLocation(rs.getString("event_location"));
        event.setEventStatus(rs.getString("event_status"));
        event.setEventPrice(rs.getBigDecimal("event_price"));
        event.setCategoryName(rs.getString("category_name"));
        return event;
    };

    public List<EventBooking> getByUser(String userId) { return jdbcTemplate.query(getByUserQuery, mapper, userId); }
    public List<EventBooking> getByVendor(String vendorId) { return jdbcTemplate.query(getByVendorQuery, mapper, vendorId); }
    public EventBooking getById(String bookingId) {
        List<EventBooking> rows = jdbcTemplate.query(getByIdQuery, mapper, bookingId);
        return rows.isEmpty() ? null : rows.get(0);
    }
    public List<EventBooking> getByEvent(String eventId) { return jdbcTemplate.query(getByEventQuery, mapper, eventId); }
    public List<EventBooking> getAll() { return jdbcTemplate.query(getAllQuery, mapper); }
    public List<EventBooking> getByStatus(String status) { return jdbcTemplate.query(getByStatusQuery, mapper, status); }

    @Override
    public Event findEventById(String eventId) {
        List<Event> events = jdbcTemplate.query(SQL_GET_EVENT_BY_ID, eventMapper, eventId);
        return events.isEmpty() ? null : events.get(0);
    }

    @Override
    public boolean existsTicketCategory(String ticketCategoryId, String eventId) {
        Integer count = jdbcTemplate.queryForObject(SQL_EXISTS_TICKET_CATEGORY, Integer.class, ticketCategoryId, eventId);
        return count != null && count > 0;
    }

    @Override
    public boolean reserveTicketCategoryCapacity(String ticketCategoryId, String eventId, int tickets) {
        return jdbcTemplate.update(SQL_RESERVE_TICKET_CATEGORY, tickets, ticketCategoryId, eventId, tickets) > 0;
    }

    @Override
    public void releaseTicketCategoryCapacity(String ticketCategoryId, String eventId, int tickets) {
        jdbcTemplate.update(SQL_RELEASE_TICKET_CATEGORY, tickets, tickets, ticketCategoryId, eventId);
    }

    @Override
    public boolean existsEventSlot(String slotId, String eventId) {
        Integer count = jdbcTemplate.queryForObject(SQL_EXISTS_EVENT_SLOT, Integer.class, slotId, eventId);
        return count != null && count > 0;
    }

    @Override
    public boolean reserveSlotCapacity(String slotId, String eventId, int tickets) {
        return jdbcTemplate.update(SQL_RESERVE_EVENT_SLOT, tickets, slotId, eventId, tickets) > 0;
    }

    @Override
    public void releaseSlotCapacity(String slotId, String eventId, int tickets) {
        jdbcTemplate.update(SQL_RELEASE_EVENT_SLOT, tickets, tickets, slotId, eventId);
    }

    @Override
    public String create(EventBooking booking) {
        String bookingId = booking.getBookingId();
        if (bookingId == null || bookingId.isBlank()) {
            bookingId = "EVTBK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
        String slotId = (booking.getSlotId() != null && !booking.getSlotId().isBlank()) ? booking.getSlotId().trim() : null;
        String ticketCategoryId = (booking.getTicketCategoryId() != null && !booking.getTicketCategoryId().isBlank())
                ? booking.getTicketCategoryId().trim()
                : null;
        jdbcTemplate.update(
                createQuery,
                bookingId,
                booking.getUserId(),
                booking.getEventId(),
                booking.getVendorId(),
                booking.getBookingDate(),
                slotId,
                ticketCategoryId,
                booking.getNumberOfTickets(),
                booking.getStatus(),
                booking.getAmount(),
                booking.getAttendeeName(),
                booking.getAttendeeEmail(),
                booking.getAttendeePhone(),
                booking.getSpecialRequests(),
                booking.getPromoCode(),
                booking.getPaymentMethod(),
                booking.getPaymentApp(),
                booking.getUpiId(),
                booking.getUserId(),
                booking.getUserId()
        );
        return bookingId;
    }

    @Override
    public String cancel(String bookingId) {
        return jdbcTemplate.update(cancelQuery, "CANCELLED", bookingId) > 0 ? bookingId : "Booking not found";
    }
}

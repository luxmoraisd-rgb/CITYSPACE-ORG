
package app.dao.impl;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import app.dao.ActivityBookingDao;
import app.entity.Booking;
import app.exception.BookingNotAvailableException;

@Repository
public class ActivityBookingDaoImpl implements ActivityBookingDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${activity.booking.insert}")
    private String insertBooking;

    @Value("${activity.booking.findById}")
    private String findById;

    @Value("${activity.booking.findByUserId}")
    private String findBookingsByUserId;

    @Value("${activity.booking.cancel}")
    private String cancelBookingSql;

    @Value("${activity.booking.slotExists}")
    private String slotExistsSql;

    @Value("${activity.booking.reserveSlot}")
    private String reserveSlotSql;

    @Value("${activity.booking.categoryExists}")
    private String categoryExistsSql;

    @Value("${activity.booking.reserveCategory}")
    private String reserveCategorySql;

    @Value("${activity.booking.findByVendorId}")
    private String findByVendorIdSql;

    @Value("${activity.booking.releaseSlot}")
    private String releaseSlotSql;

    @Value("${activity.booking.releaseCategory}")
    private String releaseCategorySql;

    public ActivityBookingDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Booking> rowMapper = new RowMapper<Booking>() {

        @Override
        public Booking mapRow(ResultSet rs, int rowNum) throws SQLException {

            Booking booking = new Booking();

            booking.setBookingId(rs.getString("booking_id"));
            booking.setUserId(rs.getString("user_id"));
            booking.setId(rs.getString("id"));
            booking.setVendorId(rs.getString("vendor_id"));
            booking.setBookingDate(rs.getString("booking_date"));
            booking.setSlotId(rs.getString("slot_id"));
            booking.setTicketCategoryId(rs.getString("ticket_category_id"));
            booking.setNumberOfGuests(rs.getInt("number_of_guests"));
            booking.setBookingStatus(rs.getString("booking_status"));
            booking.setTotalAmount(rs.getBigDecimal("total_amount"));

            booking.setAttendeeName(rs.getString("attendee_name"));
            booking.setAttendeeEmail(rs.getString("attendee_email"));
            booking.setAttendeePhone(rs.getString("attendee_phone"));
            booking.setSpecialRequests(rs.getString("special_requests"));
            booking.setPromoCode(rs.getString("promo_code"));
            booking.setPaymentMethod(rs.getString("payment_method"));
            booking.setPaymentApp(rs.getString("payment_app"));
            booking.setUpiId(rs.getString("upi_id"));

            if (rs.getTimestamp("created_at") != null) {
                booking.setCreatedAt(
                    rs.getTimestamp("created_at").toLocalDateTime()
                );
            }

            booking.setCreatedBy(rs.getString("created_by"));

            if (rs.getTimestamp("updated_at") != null) {
                booking.setUpdatedAt(
                    rs.getTimestamp("updated_at").toLocalDateTime()
                );
            }

            booking.setUpdatedBy(rs.getString("updated_by"));

            return booking;
        }
    };

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int save(Booking booking) {
        int guests = booking.getNumberOfGuests() > 0
            ? booking.getNumberOfGuests()
            : 1;

        if (booking.getSlotId() != null && !booking.getSlotId().isBlank()) {
            Integer slotExists = jdbcTemplate.queryForObject(
                slotExistsSql,
                Integer.class,
                booking.getSlotId(),
                booking.getId()
            );
            if (slotExists != null && slotExists > 0) {
                int updatedSeats = jdbcTemplate.update(
                    reserveSlotSql,
                    guests,
                    booking.getSlotId(),
                    booking.getId(),
                    guests
                );
                if (updatedSeats == 0) {
                    throw new BookingNotAvailableException(
                        "Not enough seats available for the selected slot.");
                }
            }
        }

        if (booking.getTicketCategoryId() != null
                && !booking.getTicketCategoryId().isBlank()) {
            Integer categoryExists = jdbcTemplate.queryForObject(
                categoryExistsSql,
                Integer.class,
                booking.getTicketCategoryId(),
                booking.getId());
            if (categoryExists == null || categoryExists == 0) {
                throw new IllegalArgumentException(
                    "Ticket category not found for the selected activity.");
            }

            int reservedTickets = jdbcTemplate.update(
                reserveCategorySql,
                guests,
                booking.getTicketCategoryId(),
                booking.getId(),
                guests);
            if (reservedTickets == 0) {
                throw new BookingNotAvailableException(
                    "Not enough tickets remain in the selected category.");
            }
        }

        return jdbcTemplate.update(
            insertBooking,
            booking.getBookingId(),
            booking.getUserId(),
            booking.getId(),
            booking.getVendorId(),
            booking.getBookingDate(),
            booking.getSlotId(),
            booking.getTicketCategoryId(),
            booking.getNumberOfGuests(),
            booking.getBookingStatus(),
            booking.getTotalAmount(),
            booking.getAttendeeName(),
            booking.getAttendeeEmail(),
            booking.getAttendeePhone(),
            booking.getSpecialRequests(),
            booking.getPromoCode(),
            booking.getPaymentMethod(),
            booking.getPaymentApp(),
            booking.getUpiId(),
            booking.getCreatedBy()
        );
    }

    @Override
    public Optional<Booking> findByBookingId(String bookingId) {

        List<Booking> result = jdbcTemplate.query(
            findById,
            rowMapper,
            bookingId
        );

        return result.stream().findFirst();
    }

    @Override
    public List<Booking> findByUserId(String userId) {

        return jdbcTemplate.query(
            findBookingsByUserId,
            rowMapper,
            userId
        );
    }

    @Override
    public List<Map<String, Object>> findByVendorId(String vendorId) {
        return jdbcTemplate.queryForList(findByVendorIdSql, vendorId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int cancelBooking(String bookingId) {
        Optional<Booking> existingOpt = findByBookingId(bookingId);
        int cancelled = jdbcTemplate.update(
            cancelBookingSql,
            bookingId
        );
        if (cancelled > 0 && existingOpt.isPresent()) {
            Booking existing = existingOpt.get();
            if (existing.getSlotId() != null && !existing.getSlotId().isBlank()) {
                int guests = existing.getNumberOfGuests() > 0 ? existing.getNumberOfGuests() : 1;
                jdbcTemplate.update(
                    releaseSlotSql,
                    guests,
                    existing.getSlotId()
                );
            }
            if (existing.getTicketCategoryId() != null
                    && !existing.getTicketCategoryId().isBlank()) {
                int guests = existing.getNumberOfGuests() > 0
                    ? existing.getNumberOfGuests()
                    : 1;
                jdbcTemplate.update(
                    releaseCategorySql,
                    guests,
                    existing.getTicketCategoryId(),
                    existing.getId());
            }
        }
        return cancelled;
    }
}

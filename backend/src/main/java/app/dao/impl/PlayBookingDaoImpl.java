
package app.dao.impl;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.PlayBookingDao;
import app.dto.PlayBookingRequest;
import app.dto.PlayBookingResponse;
import app.mapper.PlayBookingMapper;

@Repository
public class PlayBookingDaoImpl implements PlayBookingDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${play.booking.create}")
    private String createBookingSql;

    @Value("${play.booking.findById}")
    private String findByIdSql;

    @Value("${play.booking.findByUserId}")
    private String findByUserIdSql;

    @Value("${play.booking.cancel}")
    private String cancelBookingSql;

    @Value("${play.booking.updateStatus}")
    private String updateBookingStatusSql;

    @Value("${play.booking.findByVendorId}")
    private String findByVendorIdSql;

    @Value("${play.booking.findConfirmedAvailabilityByVendorId}")
    private String findAvailabilityByVendorIdSql;

    public PlayBookingDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public int createBooking(String bookingId, PlayBookingRequest request) {
        String initialStatus =
            ("PAY_AT_VENUE".equalsIgnoreCase(request.getPaymentMethod())
                || (request.getAmount() != null && request.getAmount().compareTo(java.math.BigDecimal.ZERO) == 0))
                ? "CONFIRMED"
                : "PENDING";

        return jdbcTemplate.update(
            createBookingSql,
            bookingId,
            request.getVendorId(),
            request.getUserId(),
            request.getCustomerName(),
            request.getMobileNumber(),
            request.getEmail(),
            request.getState(),
            request.getBookingDetails(),
            request.getBookingDate(),
            request.getAmount(),
            initialStatus
        );
    }

    @Override
    public Optional<PlayBookingResponse> findByBookingId(String bookingId) {

        try {
            PlayBookingResponse response = jdbcTemplate.queryForObject(
                findByIdSql,
                PlayBookingMapper.responseMapper(),
                bookingId
            );

            return Optional.ofNullable(response);

        } catch (EmptyResultDataAccessException exception) {
            return Optional.empty();
        }
    }

    @Override
    public List<PlayBookingResponse> findByUserId(String userId) {

        return jdbcTemplate.query(
            findByUserIdSql,
            PlayBookingMapper.responseMapper(),
            userId
        );
    }

    @Override
    public List<Map<String, Object>> findByVendorId(String vendorId) {
        return jdbcTemplate.queryForList(findByVendorIdSql, vendorId);
    }

    @Override
    public List<Map<String, Object>> findAvailabilityByVendorId(String vendorId) {
        return jdbcTemplate.queryForList(findAvailabilityByVendorIdSql, vendorId);
    }

    @Override
    public int cancelBooking(String bookingId) {

        return jdbcTemplate.update(
            cancelBookingSql,
            bookingId
        );
    }

    @Override
    public int updateBookingStatus(String bookingId, String status) {

        return jdbcTemplate.update(
            updateBookingStatusSql,
            status,
            bookingId
        );
    }
}

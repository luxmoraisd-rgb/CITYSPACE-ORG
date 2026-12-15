package app.dao.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.PropertySource;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserPaymentDao;
import app.entity.Booking;
import app.entity.BookingCancellation;
import app.entity.Payment;
import app.entity.PaymentRefund;
import app.mapper.BookingCancellationRowMapper;
import app.mapper.BookingRowMapper;
import app.mapper.PaymentRefundRowMapper;
import app.mapper.PaymentRowMapper;

@Repository

public class UserPaymentDaoImpl implements UserPaymentDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;
    
    @Autowired
    private PaymentRowMapper paymentRowMapper;
    
    @Autowired
    private PaymentRefundRowMapper refundRowMapper;
    
    @Autowired
    private BookingRowMapper bookingRowMapper;
    
    @Autowired
    private BookingCancellationRowMapper cancellationRowMapper;
    @Value("${payment.getLatestPaymentId}")
    private String getLatestPaymentIdSql;
    
    @Value("${payment.savePayment}")
    private String savePaymentSql;

    @Value("${payment.getPaymentById}")
    private String getPaymentByIdSql;

    @Value("${payment.getPaymentByOrderId}")
    private String getPaymentByOrderIdSql;

    @Value("${payment.updatePaymentStatus}")
    private String updatePaymentStatusSql;
    
    @Value("${payment.getPaymentByBookingId}")
    private String getPaymentByBookingIdSql;
    
    @Value("${payment.getUserPaymentHistory}")
    private String getUserPaymentHistorySql;
    


    @Value("${paymentRefund.getByRazorpayId}")
    private String getRefundByRazorpayIdSql;

    @Value("${paymentRefund.updateStatus}")
    private String updateRefundStatusSql;
    

    
    @Value("${payment.cancelPayment}")
    private String cancelPaymentSql;
    
    @Value("${payment.updateStatusAndMethod}")
    private String updateStatusAndMethodSql;
    
    
    @Value("${cancellation.getBookingById}")
    private String getBookingByIdQuery;

    @Value("${cancellation.checkPendingRequest}")
    private String checkPendingRequestQuery;

    @Value("${cancellation.getLatestId}")
    private String getLatestCancellationIdQuery;

    @Value("${cancellation.saveRequest}")
    private String saveCancellationRequestQuery;
    
    @Value("${cancellation.getUserHistory}")
    private String getUserHistoryQuery;
   

    @Override
    public int savePayment(Payment payment) {

        return jdbcTemplate.update(
                savePaymentSql,
                payment.getPaymentId(),
                payment.getBookingId(),
                payment.getUserId(),
                payment.getRazorpayOrderId(),
                payment.getRazorpayPaymentId(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getPaymentStatus(),
                payment.getPaymentType(),
                payment.getCreatedAt(),
                payment.getUpdatedAt()
        );
    }

    @Override
    public Payment getPaymentById(String paymentId) {

            return jdbcTemplate.queryForObject(
                    getPaymentByIdSql,
                    paymentRowMapper,
                    paymentId
            );

       
    }

    @Override
    public Payment getPaymentByOrderId(String razorpayOrderId) {

        try {
            return jdbcTemplate.queryForObject(
                    getPaymentByOrderIdSql,
                    paymentRowMapper,
                    razorpayOrderId
            );

        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public int updatePaymentStatus(
            String paymentId,
            String paymentStatus,
            String razorpayPaymentId) {

        return jdbcTemplate.update(
                updatePaymentStatusSql,
                paymentStatus,
                razorpayPaymentId,
                LocalDateTime.now(),
                paymentId
        );
    }


    @Override
    public Payment getPaymentByBookingId(String bookingId) {

            return jdbcTemplate.queryForObject(
            getPaymentByBookingIdSql,
            paymentRowMapper,
            bookingId
    );
            
           
}
    
    @Override
    public List<Payment> getUserPaymentHistory(String userId) {

        return jdbcTemplate.query(
                getUserPaymentHistorySql,
                paymentRowMapper,
                userId);
    }
    
    
    
    
    
   
    
    @Override
    public String getLatestPaymentId() {

        try {
            return jdbcTemplate.queryForObject(
                    getLatestPaymentIdSql,
                    String.class);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public int updatePaymentStatusAndMethod(
            String paymentId,
            String paymentStatus,
            String razorpayPaymentId,
            String paymentType) {

        
        return jdbcTemplate.update(
                updateStatusAndMethodSql,
                paymentStatus,
                razorpayPaymentId,
                paymentType,
                paymentId
        );
    }
    
    @Override
    public PaymentRefund getRefundByRazorpayId(String razorpayRefundId) {

        return jdbcTemplate.queryForObject(
                getRefundByRazorpayIdSql,
                refundRowMapper,
                razorpayRefundId);
    }
    
    @Override
    public int updateRefundStatus(
            String razorpayRefundId,
            String refundStatus) {

        return jdbcTemplate.update(
                updateRefundStatusSql,
                refundStatus,
                LocalDateTime.now(),
                razorpayRefundId);
    }
    
   

    	@Override
    	public Booking getBookingById(String bookingId) {

    	    List<Booking> bookings = jdbcTemplate.query(
    	            getBookingByIdQuery,
    	            bookingRowMapper,
    	            bookingId);

    	    return bookings.isEmpty() ? null : bookings.get(0);
    	}
    
    @Override
    public boolean hasPendingCancellation(
            String bookingId) {

        Integer count = jdbcTemplate.queryForObject(
                checkPendingRequestQuery,
                Integer.class,
                bookingId);

        return count != null && count > 0;
    }

    @Override
    public String getLatestCancellationId() {

        return jdbcTemplate.query(
                getLatestCancellationIdQuery,
                rs -> rs.next()
                        ? rs.getString("cancellation_id")
                        : null);
    }

    @Override
    public void saveCancellationRequest(
            BookingCancellation cancellation) {

        jdbcTemplate.update(
                saveCancellationRequestQuery,
                cancellation.getCancellationId(),
                cancellation.getBookingId(),
                cancellation.getUserId(),
                cancellation.getCancellationReason());
    }
    
    
    @Override
    public List<BookingCancellation> getUserCancellationHistory(
            String userId) {

        return jdbcTemplate.query(
                getUserHistoryQuery,
                cancellationRowMapper,
                userId);
    }
}



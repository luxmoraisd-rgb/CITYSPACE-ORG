
package app.dao.impl;

import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.PaymentDao;

@Repository
public class PaymentDaoImpl implements PaymentDao {

    // ==========================================
    // JDBC TEMPLATE
    // ==========================================

    @Autowired
    private JdbcTemplate jdbcTemplate;


    // ==========================================
    // SQL QUERIES
    // ==========================================

    @Value("${store.savePayment}")
    private String savePaymentQuery;

    @Value("${store.updatePayment}")
    private String updatePaymentQuery;


    // ==========================================
    // SAVE PAYMENT
    // ==========================================

    @Override
    public void savePayment(
            String paymentId,
            String bookingId,
            BigDecimal bookingAmount,
            BigDecimal gstPercentage,
            BigDecimal gstAmount,
            BigDecimal convenienceFee,
            BigDecimal totalAmount,
            String paymentMethod,
            String paymentStatus,
            String transactionId) {

        jdbcTemplate.update(
                savePaymentQuery,
                paymentId,
                bookingId,
                bookingAmount,
                gstPercentage,
                gstAmount,
                convenienceFee,
                totalAmount,
                paymentMethod,
                paymentStatus,
                transactionId);
    }


    // ==========================================
    // UPDATE PAYMENT
    // ==========================================

    @Override
    public void updatePayment(
            String paymentId,
            String bookingId,
            String paymentStatus,
            String transactionId) {

        jdbcTemplate.update(
                updatePaymentQuery,
                bookingId,
                paymentStatus,
                transactionId,
                paymentId);
    }

}

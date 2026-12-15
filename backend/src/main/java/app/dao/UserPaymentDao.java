
package app.dao;

import java.util.List;

import app.entity.Booking;
import app.entity.BookingCancellation;
import app.entity.Payment;
import app.entity.PaymentRefund;

public interface UserPaymentDao {

    // Save payment record
    int savePayment(Payment payment);

    // Get latest payment ID (CSPAY001, CSPAY002...)
    String getLatestPaymentId();

    // Get payment by payment ID
    Payment getPaymentById(String paymentId);

    // Get payment by Razorpay order ID
    Payment getPaymentByOrderId(String razorpayOrderId);

    // Update payment status
    int updatePaymentStatus(
            String paymentId,
            String paymentStatus,
            String razorpayPaymentId);

    // Update payment status and actual payment method
    int updatePaymentStatusAndMethod(
            String paymentId,
            String paymentStatus,
            String razorpayPaymentId,
            String paymentType);

    // Get payment by booking ID
    Payment getPaymentByBookingId(String bookingId);

    // Get user payment history
    List<Payment> getUserPaymentHistory(String userId);
    
    PaymentRefund getRefundByRazorpayId(String razorpayRefundId);

    int updateRefundStatus(String razorpayRefundId, String refundStatus);

    Booking getBookingById(String bookingId);

    boolean hasPendingCancellation(String bookingId);

    String getLatestCancellationId();

    void saveCancellationRequest(
            BookingCancellation cancellation);
    
    List<BookingCancellation> getUserCancellationHistory(String userId);
}


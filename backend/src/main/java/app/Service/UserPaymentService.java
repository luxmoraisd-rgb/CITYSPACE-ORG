package app.service;

import java.util.List;

import app.dto.CancellationRequest;
import app.dto.CancellationResponse;
import app.dto.PaymentDetailsResponse;
import app.dto.PaymentRefundRequest;
import app.dto.PaymentRefundResponse;
import app.dto.PaymentResponse;
import app.entity.BookingCancellation;
import app.entity.Payment;

public interface UserPaymentService {
	  PaymentResponse createPaymentOrder(
	            String bookingId,
	            String userId);

	    boolean verifyPayment(
	            String razorpayOrderId,
	            String razorpayPaymentId,
	            String razorpaySignature);
	    
	 // Get payment information by booking ID
	    PaymentDetailsResponse getPaymentByBookingId(
	            String bookingId,
	            String userId);
	    
	    PaymentDetailsResponse getPaymentById(String paymentId, String userId);
	    
	    List<PaymentDetailsResponse> getUserPaymentHistory(String userId);
	    
	    void processWebhook(String payload, String signature);
	    
	    
	    
	    
	    CancellationResponse requestCancellation(
	            CancellationRequest request);
	    
	    List<BookingCancellation> getUserCancellationHistory(
	            String userId);
}

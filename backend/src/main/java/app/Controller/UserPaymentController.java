package app.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.CancellationRequest;
import app.dto.CancellationResponse;
import app.dto.PaymentDetailsResponse;
import app.dto.PaymentResponse;
import app.entity.BookingCancellation;
import app.service.impl.UserPaymentServiceImpl;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/user")
public class UserPaymentController {

    @Autowired
    private UserPaymentServiceImpl userPaymentService;

    // Create Razorpay Order
    @PostMapping("/payment/create-order")
    public ResponseEntity<?> createPaymentOrder(
            @RequestParam String bookingId,
            @RequestParam String userId) {

        PaymentResponse response = userPaymentService.createPaymentOrder(
                bookingId,
                userId);

        return ResponseEntity.ok(response);
    }

    // Verify Razorpay Payment
    @PostMapping("/payment/verify")
    public ResponseEntity<?> verifyPayment(
            @RequestBody Map<String, String> request) {

        String razorpayOrderId = request.get("razorpay_order_id");
        String razorpayPaymentId = request.get("razorpay_payment_id");
        String razorpaySignature = request.get("razorpay_signature");

        if (razorpayOrderId == null || razorpayPaymentId == null
                || razorpaySignature == null) {

            return ResponseEntity.badRequest()
                    .body("Missing Razorpay payment verification details");
        }

        boolean verified = userPaymentService.verifyPayment(
                razorpayOrderId,
                razorpayPaymentId,
                razorpaySignature);

        if (verified) {
            return ResponseEntity.ok(
                    Map.of(
                            "message", "Payment verified successfully",
                            "paymentStatus", "SUCCESS"));
        }

        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of(
                        "message", "Payment verification failed",
                        "paymentStatus", "FAILED"));
    }
     

    @GetMapping("/payment/{bookingId}")
    public ResponseEntity<?> getPaymentByBookingId(
            @PathVariable String bookingId,
            @RequestParam String userId) {

        PaymentDetailsResponse response =
                userPaymentService.getPaymentByBookingId(bookingId,userId);

        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/payment/details/{paymentId}")
    public ResponseEntity<PaymentDetailsResponse> getPaymentById(
            @PathVariable String paymentId,
            @RequestParam String userId) {

        PaymentDetailsResponse response =
                userPaymentService.getPaymentById(paymentId, userId);

        return ResponseEntity.ok(response);
    }
    
    @PostMapping("/webhook")
    public ResponseEntity<String> handleRazorpayWebhook(
            @RequestBody String payload,
            @RequestHeader("X-Razorpay-Signature") String signature) {

        userPaymentService.processWebhook(payload, signature);

        return ResponseEntity.ok("Webhook processed successfully");
    }
    
 // Get User Payment History
    @GetMapping("/payment/history")
    public ResponseEntity<?> getUserPaymentHistory(
            @RequestParam String userId) {

        List<PaymentDetailsResponse> response =
                userPaymentService.getUserPaymentHistory(userId);

        return ResponseEntity.ok(response);
    }
    
    
    
    @PostMapping("/cancellation/request")
    public ResponseEntity<?> requestCancellation(
            @RequestBody CancellationRequest request) {

        CancellationResponse response =
                userPaymentService.requestCancellation(request);

        return new ResponseEntity<>(
                response,
                HttpStatus.CREATED);
    }
    
 // GET USER CANCELLATION HISTORY
    @GetMapping("/history")
    public ResponseEntity<?> getUserCancellationHistory(
            @RequestParam String userId) {

        List<BookingCancellation> response =
                userPaymentService.getUserCancellationHistory(userId);

        return ResponseEntity.ok(response);
    }
}


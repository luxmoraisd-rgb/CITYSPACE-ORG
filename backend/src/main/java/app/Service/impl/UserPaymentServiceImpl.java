package app.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.razorpay.Customer;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;

import app.dao.ActivityDao;
import app.dao.BookingDao;
import app.dao.BookingHistoryDao;
import app.dao.PlayBookingDao;
import app.dao.UserDiningDao;
import app.dao.UserPaymentDao;
import app.dto.CancellationRequest;
import app.dto.CancellationResponse;
import app.dto.PaymentDetailsResponse;
import app.dto.PaymentResponse;
import app.dto.PlayBookingResponse;
import app.entity.Booking;
import app.entity.BookingCancellation;
import app.entity.Event;
import app.entity.Payment;
import app.entity.PaymentRefund;
import app.exception.AccessDeniedException;
import app.exception.BookingNotFoundException;
import app.exception.CancellationAlreadyExistsException;
import app.exception.PaymentNotFoundException;
import app.exception.PaymentNotPendingException;
import app.exception.PaymentOwnershipException;
import app.exception.PaymentProcessingException;
import app.exception.PaymentVerificationException;
import app.service.UserPaymentService;

@Service
public class UserPaymentServiceImpl implements UserPaymentService {

    @Autowired
    private UserPaymentDao userPaymentDao;

    @Autowired
    private UserDiningDao userDiningDao;

    @Autowired
    private ActivityDao activityDao;

    @Autowired
    private PlayBookingDao playBookingDao;

    @Autowired(required = false)
    private BookingDao bookingDao;

    @Autowired(required = false)
    private BookingHistoryDao bookingHistoryDao;

    @Autowired
    private RazorpayClient razorpayClient;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret}")
    private String razorpayKeySecret;

    @Value("${razorpay.webhook.secret}")
    private String razorpayWebhookSecret;

    // ------------------------------------------------
    // 1. GENERATE COMMON PAYMENT ID
    // ------------------------------------------------

    private String generatePaymentId() {

        String latestId = userPaymentDao.getLatestPaymentId();

        int nextNumber = 1;

        if (latestId != null && latestId.startsWith("CSPAY")) {
            try {
                nextNumber = Integer.parseInt(latestId.substring(5)) + 1;
            } catch (NumberFormatException e) {
                throw new PaymentProcessingException(
                        "Unable to generate payment ID: " + latestId, e);
            }
        }

        return String.format("CSPAY%03d", nextNumber);
    }

    // ------------------------------------------------
    // 2. NORMALIZE RAZORPAY PAYMENT METHOD
    // ------------------------------------------------

    private String normalizePaymentType(String method) {

        if (method == null || method.isBlank()) {
            return null;
        }

        switch (method.toLowerCase(Locale.ROOT)) {

            case "upi":
                return "UPI";

            case "card":
                return "CARD";

            case "netbanking":
                return "NETBANKING";

            case "wallet":
                return "WALLET";

            case "emi":
                return "EMI";

            case "paylater":
                return "PAYLATER";

            default:
                return method.toUpperCase(Locale.ROOT);
        }
    }

    // ------------------------------------------------
    // 3. CREATE COMMON PAYMENT ORDER
    // ------------------------------------------------

    @Override
    @Transactional
    public PaymentResponse createPaymentOrder(
            String bookingId,
            String userId) {

        Booking booking = userDiningDao.getBooking(bookingId);
        PlayBookingResponse playBooking = null;
        String category;
        BigDecimal amount;

        if (booking != null) {
            if (!Objects.equals(booking.getUserId(), userId)) {
                throw new PaymentOwnershipException(
                        "This booking does not belong to the user");
            }

            if (!"PENDING".equalsIgnoreCase(booking.getBookingStatus())) {
                throw new PaymentNotPendingException(
                        "Only PENDING bookings can create a payment order");
            }

            Event event = userDiningDao.getEventForBooking(booking.getId());
            if (event != null) {
                category = (event.getCategoryName() != null && !event.getCategoryName().isBlank())
                        ? event.getCategoryName().trim()
                        : "EVENT";
            } else if (booking.getId() != null
                    && activityDao.findById(booking.getId()).isPresent()) {
                category = "ACTIVITY";
            } else {
                throw new PaymentProcessingException(
                        "Unable to identify booking category");
            }

            amount = "DINING".equalsIgnoreCase(category)
                    ? BigDecimal.valueOf(100)
                    : booking.getTotalAmount();
        } else {
            playBooking = playBookingDao.findByBookingId(bookingId)
                    .orElseThrow(() -> new BookingNotFoundException(
                            "Booking not found: " + bookingId));

            if (!Objects.equals(playBooking.getUserId(), userId)) {
                throw new PaymentOwnershipException(
                        "This booking does not belong to the user");
            }

            if (!"PENDING".equalsIgnoreCase(playBooking.getStatus())) {
                throw new PaymentNotPendingException(
                        "Only PENDING bookings can create a payment order");
            }

            category = "PLAY";
            amount = playBooking.getAmount();
        }

    // 6. Validate amount
    if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
        throw new PaymentProcessingException(
                "Invalid booking amount");
    }

    try {
        amount = amount.setScale(2, RoundingMode.UNNECESSARY);
    } catch (ArithmeticException e) {
        throw new PaymentProcessingException(
                "Booking amount cannot have more than two decimal places", e);
    }

    // 7. Convert INR to paise
    long amountInPaise = amount
            .multiply(BigDecimal.valueOf(100))
            .longValueExact();

    // 8. Generate payment ID
    String paymentId = generatePaymentId();

    // 9. Prepare Razorpay order request
    JSONObject orderRequest = new JSONObject();

    orderRequest.put("amount", amountInPaise);
    orderRequest.put("currency", "INR");
    orderRequest.put("receipt", paymentId);
    orderRequest.put("payment_capture", 1);

    JSONObject notes = new JSONObject();

    notes.put("bookingId", bookingId);
    notes.put("userId", userId);
    notes.put("category", category);

    orderRequest.put("notes", notes);

    try {

        String razorpayCustomerId = null;
        if (booking != null && "CARD".equalsIgnoreCase(booking.getPaymentMethod())) {
            JSONObject customerRequest = new JSONObject();
            customerRequest.put("name", booking.getAttendeeName());
            customerRequest.put("email", booking.getAttendeeEmail());
            customerRequest.put("contact", booking.getAttendeePhone());
            customerRequest.put("fail_existing", "0");

            Customer customer;
            try {
                customer = razorpayClient.customers.create(customerRequest);
            } catch (RazorpayException e) {
                throw new PaymentProcessingException(
                        "Unable to prepare saved-card checkout with Razorpay", e);
            }
            razorpayCustomerId = customer.get("id");
            if (razorpayCustomerId == null || razorpayCustomerId.isBlank()) {
                throw new PaymentProcessingException(
                        "Razorpay did not return a customer ID for saved-card checkout");
            }
        }

        // 10. Create Razorpay order
        Order order = razorpayClient.orders.create(orderRequest);

        String razorpayOrderId = order.get("id");

        // 11. Save payment details
        Payment payment = new Payment();

        payment.setPaymentId(paymentId);
        payment.setBookingId(bookingId);
        payment.setUserId(userId);
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setRazorpayPaymentId(null);
        payment.setAmount(amount);
        payment.setCurrency("INR");
        payment.setPaymentStatus("CREATED");
        payment.setPaymentType(null);
        payment.setCreatedAt(LocalDateTime.now());
        payment.setUpdatedAt(LocalDateTime.now());

        userPaymentDao.savePayment(payment);

        // 12. Prepare response
        PaymentResponse response = new PaymentResponse();

        response.setBookingId(bookingId);
        response.setRazorpayOrderId(razorpayOrderId);
        response.setRazorpayCustomerId(razorpayCustomerId);
        response.setRazorpayKeyId(razorpayKeyId);
        response.setAmount(amountInPaise);
        response.setCurrency("INR");
        response.setPaymentStatus("CREATED");

        return response;

    } catch (PaymentProcessingException e) {
        throw e;

    } catch (RazorpayException e) {

        throw new PaymentProcessingException(
                "Unable to create Razorpay payment order", e);

    } catch (Exception e) {

        throw new PaymentProcessingException(
                "Unable to save payment details", e);
    }
}



    // ------------------------------------------------
    // 4. VERIFY PAYMENT
    // ------------------------------------------------

    @Override
    @Transactional
    public boolean verifyPayment(
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature) {

        Payment payment = userPaymentDao.getPaymentByOrderId(
                razorpayOrderId);

        if (payment == null) {
            throw new PaymentNotFoundException(
                    "Payment not found for order: " + razorpayOrderId);
        }

        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
            return true;
        }

        if (!"CREATED".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new PaymentNotPendingException(
                    "Payment cannot be verified. Current status: "
                    + payment.getPaymentStatus());
        }

        String payload = razorpayOrderId + "|" + razorpayPaymentId;

        try {

            boolean signatureValid = Utils.verifySignature(
                    payload,
                    razorpaySignature,
                    razorpayKeySecret);

            if (!signatureValid) {
                throw new PaymentVerificationException(
                        "Invalid Razorpay payment signature");
            }

        } catch (PaymentVerificationException e) {
            throw e;
        } catch (Exception e) {
            throw new PaymentVerificationException(
                    "Payment signature verification failed", e);
        }

        try {

            // Fetch actual payment details from Razorpay.
            com.razorpay.Payment razorpayPayment =
                    razorpayClient.payments.fetch(razorpayPaymentId);

            String fetchedOrderId = razorpayPayment.get("order_id");
            String razorpayStatus = razorpayPayment.get("status");
            String razorpayMethod = razorpayPayment.get("method");
            String razorpayCurrency = razorpayPayment.get("currency");

            long razorpayAmount =
                    ((Number) razorpayPayment.get("amount")).longValue();

            long expectedAmount = payment.getAmount()
                    .multiply(BigDecimal.valueOf(100))
                    .longValueExact();

            if (!Objects.equals(razorpayOrderId, fetchedOrderId)) {
                throw new PaymentVerificationException(
                        "Razorpay order ID mismatch");
            }

            if (razorpayAmount != expectedAmount
                    || payment.getCurrency() == null
                    || !payment.getCurrency().equalsIgnoreCase(razorpayCurrency)) {

                throw new PaymentVerificationException(
                        "Payment amount or currency mismatch");
            }

            if (!"captured".equalsIgnoreCase(razorpayStatus)) {
                throw new PaymentVerificationException(
                        "Payment is not captured. Current status: "
                        + razorpayStatus);
            }

            String paymentType = normalizePaymentType(razorpayMethod);

            if (paymentType == null) {
                throw new PaymentVerificationException(
                        "Unable to identify payment method");
            }

            confirmBookingPayment(payment, razorpayPaymentId, paymentType, false);

            return true;

        } catch (PaymentVerificationException
                | PaymentNotFoundException
                | PaymentOwnershipException
                | PaymentNotPendingException
                | BookingNotFoundException e) {

            throw e;

        } catch (Exception e) {

            throw new PaymentProcessingException(
                    "Unable to verify Razorpay payment", e);
        }
    }

    // ------------------------------------------------
    // 5. GET PAYMENT BY BOOKING ID
    // ------------------------------------------------

    @Override
    public PaymentDetailsResponse getPaymentByBookingId(
            String bookingId,
            String userId) {

        Booking booking = userDiningDao.getBooking(bookingId);

        if (booking == null) {
            throw new BookingNotFoundException(
                    "Booking not found: " + bookingId);
        }

        if (!Objects.equals(booking.getUserId(), userId)) {
            throw new PaymentOwnershipException(
                    "This booking does not belong to the user");
        }

        Payment payment;

        try {
            payment = userPaymentDao.getPaymentByBookingId(bookingId);
        } catch (EmptyResultDataAccessException e) {
            throw new PaymentNotFoundException(
                    "Payment not found for booking: " + bookingId);
        }

        if (payment == null) {
            throw new PaymentNotFoundException(
                    "Payment not found for booking: " + bookingId);
        }

        return convertToPaymentResponse(payment);
    }

    // ------------------------------------------------
    // 6. GET PAYMENT BY PAYMENT ID
    // ------------------------------------------------

    @Override
    public PaymentDetailsResponse getPaymentById(
            String paymentId,
            String userId) {

        Payment payment;

        try {
            payment = userPaymentDao.getPaymentById(paymentId);
        } catch (EmptyResultDataAccessException e) {
            throw new PaymentNotFoundException(
                    "Payment not found: " + paymentId);
        }

        if (payment == null) {
            throw new PaymentNotFoundException(
                    "Payment not found: " + paymentId);
        }

        if (!Objects.equals(payment.getUserId(), userId)) {
            throw new PaymentOwnershipException(
                    "This payment does not belong to the user");
        }

        return convertToPaymentResponse(payment);
    }

    // ------------------------------------------------
    // 7. GET USER PAYMENT HISTORY
    // ------------------------------------------------

    @Override
    public List<PaymentDetailsResponse> getUserPaymentHistory(String userId) {

        List<Payment> payments =
                userPaymentDao.getUserPaymentHistory(userId);

        return payments.stream()
                .map(this::convertToPaymentResponse)
                .toList();
    }

    // ------------------------------------------------
    // 8. PROCESS RAZORPAY WEBHOOK
    // ------------------------------------------------

    @Override
    @Transactional
    public void processWebhook(String payload, String signature) {

        // Verify webhook signature.
        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            SecretKeySpec secretKey = new SecretKeySpec(
                    razorpayWebhookSecret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256");

            mac.init(secretKey);

            byte[] hash = mac.doFinal(
                    payload.getBytes(StandardCharsets.UTF_8));

            String generatedSignature = HexFormat.of().formatHex(hash);

            boolean validSignature = MessageDigest.isEqual(
                    generatedSignature.getBytes(StandardCharsets.US_ASCII),
                    signature.trim().getBytes(StandardCharsets.US_ASCII));

            if (!validSignature) {
                throw new PaymentVerificationException(
                        "Invalid Razorpay webhook signature");
            }

        } catch (PaymentVerificationException e) {
            throw e;
        } catch (Exception e) {
            throw new PaymentVerificationException(
                    "Webhook signature verification failed", e);
        }

        JSONObject webhook = new JSONObject(payload);
        String event = webhook.getString("event");

        // Refund webhook events.
        if (event.startsWith("refund.")) {
            handleRefundWebhook(webhook, event);
            return;
        }

        if (!event.equals("payment.captured")
                && !event.equals("payment.failed")) {
            return;
        }

        JSONObject paymentEntity = webhook
                .getJSONObject("payload")
                .getJSONObject("payment")
                .getJSONObject("entity");

        String razorpayPaymentId = paymentEntity.getString("id");
        String razorpayOrderId = paymentEntity.getString("order_id");

        Payment payment = userPaymentDao.getPaymentByOrderId(
                razorpayOrderId);

        if (payment == null) {
            throw new PaymentNotFoundException(
                    "Payment not found for order: " + razorpayOrderId);
        }

        // Failed payment.
        if (event.equals("payment.failed")) {

            if (!"SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())
                    && !"CANCELLED".equalsIgnoreCase(payment.getPaymentStatus())) {

                userPaymentDao.updatePaymentStatus(
                        payment.getPaymentId(),
                        "FAILED",
                        razorpayPaymentId);
            }

            return;
        }

        // Validate amount and currency.
        long razorpayAmount = paymentEntity.getLong("amount");

        long expectedAmount = payment.getAmount()
                .multiply(BigDecimal.valueOf(100))
                .longValueExact();

        String razorpayCurrency = paymentEntity.getString("currency");

        if (razorpayAmount != expectedAmount
                || payment.getCurrency() == null
                || !payment.getCurrency().equalsIgnoreCase(razorpayCurrency)) {

            throw new PaymentVerificationException(
                    "Payment amount or currency mismatch");
        }

        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
            return;
        }

        if (!"CREATED".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new PaymentNotPendingException(
                    "Payment cannot be captured from status: "
                    + payment.getPaymentStatus());
        }

        String razorpayMethod = paymentEntity.optString("method", null);
        String paymentType = normalizePaymentType(razorpayMethod);

        if (paymentType == null) {
            throw new PaymentVerificationException(
                    "Unable to identify Razorpay payment method");
        }

        confirmBookingPayment(payment, razorpayPaymentId, paymentType, true);
    }

    private void confirmBookingPayment(
            Payment payment,
            String razorpayPaymentId,
            String paymentType,
            boolean allowAlreadyConfirmed) {

        Booking booking = userDiningDao.getBooking(payment.getBookingId());
        PlayBookingResponse playBooking = booking == null
                ? playBookingDao.findByBookingId(payment.getBookingId()).orElse(null)
                : null;
        Map<String, Object> storeBooking = (booking == null && playBooking == null && bookingDao != null)
                ? bookingDao.findStoreBookingSummary(payment.getBookingId()).orElse(null)
                : null;

        if (booking == null && playBooking == null && storeBooking == null) {
            throw new BookingNotFoundException(
                    "Booking not found: " + payment.getBookingId());
        }

        String bookingUserId = booking != null
                ? booking.getUserId()
                : playBooking != null
                        ? playBooking.getUserId()
                        : (String) storeBooking.get("user_id");
        String bookingStatus = booking != null
                ? booking.getBookingStatus()
                : playBooking != null
                        ? playBooking.getStatus()
                        : (String) storeBooking.get("booking_status");

        if (!Objects.equals(payment.getUserId(), bookingUserId)) {
            throw new PaymentOwnershipException(
                    "Payment and booking user mismatch");
        }

        boolean isPending = "PENDING".equalsIgnoreCase(bookingStatus);
        boolean isConfirmed = "CONFIRMED".equalsIgnoreCase(bookingStatus);

        if (!isPending && !(allowAlreadyConfirmed && isConfirmed)) {
            if (!allowAlreadyConfirmed) {
                throw new PaymentNotPendingException(
                        "Booking is not pending. Payment cannot confirm it.");
            }
            throw new PaymentProcessingException(
                    "Booking cannot be confirmed from status: " + bookingStatus);
        }

        String priorPaymentType = payment.getPaymentType();

        userPaymentDao.updatePaymentStatusAndMethod(
                payment.getPaymentId(),
                "SUCCESS",
                razorpayPaymentId,
                paymentType);

        if (!isPending) {
            return;
        }

        if (booking != null) {
            userDiningDao.updateBookingStatus(
                    booking.getBookingId(),
                    "CONFIRMED",
                    booking.getUserId(),
                    LocalDateTime.now());

            userDiningDao.updateTableBookingStatus(
                    booking.getBookingId(),
                    "BOOKED");
        } else if (playBooking != null) {
            if (playBookingDao.updateBookingStatus(
                    playBooking.getBookingId(), "CONFIRMED") <= 0) {
                throw new PaymentProcessingException(
                        "Play booking could not be confirmed");
            }
        } else {
            bookingDao.confirmStoreBooking(payment.getBookingId());
            if ("CART".equalsIgnoreCase(priorPaymentType)) {
                bookingDao.clearCart(bookingUserId);
            }
            if (bookingHistoryDao != null) {
                try {
                    bookingHistoryDao.insertBookingHistory(payment.getBookingId(), bookingUserId);
                } catch (Exception ignored) {
                    // Do not fail payment verification if history snapshot insert fails
                }
            }
        }
    }

    // ------------------------------------------------
    // 9. REFUND WEBHOOK HANDLING
    // ------------------------------------------------

    private void handleRefundWebhook(JSONObject webhook, String event) {

        JSONObject refundEntity = webhook
                .getJSONObject("payload")
                .getJSONObject("refund")
                .getJSONObject("entity");

        String razorpayRefundId = refundEntity.getString("id");
        String razorpayPaymentId = refundEntity.getString("payment_id");

        long razorpayAmount = refundEntity.getLong("amount");
        String razorpayCurrency = refundEntity.getString("currency");

        PaymentRefund refund;

        try {
            refund = userPaymentDao.getRefundByRazorpayId(
                    razorpayRefundId);
        } catch (EmptyResultDataAccessException e) {
            throw new PaymentNotFoundException(
                    "Refund not found: " + razorpayRefundId);
        }

        if (refund == null) {
            throw new PaymentNotFoundException(
                    "Refund not found: " + razorpayRefundId);
        }

        Payment payment;

        try {
            payment = userPaymentDao.getPaymentById(
                    refund.getPaymentId());
        } catch (EmptyResultDataAccessException e) {
            throw new PaymentNotFoundException(
                    "Payment not found for refund: " + refund.getPaymentId());
        }

        if (payment == null) {
            throw new PaymentNotFoundException(
                    "Payment not found for refund: " + refund.getPaymentId());
        }

        if (!Objects.equals(
                payment.getRazorpayPaymentId(), razorpayPaymentId)) {

            throw new PaymentVerificationException(
                    "Refund payment reference mismatch");
        }

        long expectedRefundAmount = refund.getRefundAmount()
                .multiply(BigDecimal.valueOf(100))
                .longValueExact();

        if (razorpayAmount != expectedRefundAmount
                || refund.getCurrency() == null
                || !refund.getCurrency().equalsIgnoreCase(razorpayCurrency)) {

            throw new PaymentVerificationException(
                    "Refund amount or currency mismatch");
        }

        String refundStatus;

        switch (event) {

            case "refund.created":
                refundStatus = "PENDING";
                break;

            case "refund.processed":
                refundStatus = "PROCESSED";
                break;

            case "refund.failed":
                refundStatus = "FAILED";
                break;

            default:
                return;
        }

        userPaymentDao.updateRefundStatus(
                razorpayRefundId,
                refundStatus);
    }

    // ------------------------------------------------
    // 10. CONVERT PAYMENT ENTITY TO RESPONSE
    // ------------------------------------------------

    private PaymentDetailsResponse convertToPaymentResponse(
            Payment payment) {

        PaymentDetailsResponse response = new PaymentDetailsResponse();

        response.setPaymentId(payment.getPaymentId());
        response.setBookingId(payment.getBookingId());
        response.setRazorpayOrderId(payment.getRazorpayOrderId());
        response.setRazorpayPaymentId(payment.getRazorpayPaymentId());
        response.setAmount(payment.getAmount());
        response.setCurrency(payment.getCurrency());
        response.setPaymentStatus(payment.getPaymentStatus());
        response.setPaymentType(payment.getPaymentType());
        response.setCreatedAt(payment.getCreatedAt());
        response.setUpdatedAt(payment.getUpdatedAt());

        return response;
    }

   
   
    @Override
    @Transactional
    public CancellationResponse requestCancellation(
            CancellationRequest request) {

        // 1. Validate request
        if (request.getBookingId() == null
                || request.getBookingId().isBlank()) {
            throw new IllegalArgumentException(
                    "Booking ID is required");
        }

        if (request.getUserId() == null
                || request.getUserId().isBlank()) {
            throw new IllegalArgumentException(
                    "User ID is required");
        }

        if (request.getCancellationReason() == null
                || request.getCancellationReason().isBlank()) {
            throw new IllegalArgumentException(
                    "Cancellation reason is required");
        }

        // 2. Fetch booking
        Booking booking = userPaymentDao.getBookingById(
                request.getBookingId());

        if (booking == null) {
            throw new BookingNotFoundException(
                    "Booking not found: " + request.getBookingId());
        }

        // 3. Verify booking ownership
        if (!request.getUserId().equals(booking.getUserId())) {
            throw new AccessDeniedException(
                    "You are not authorized to cancel this booking");
        }

        // 4. Validate booking status
        if (!"CONFIRMED".equalsIgnoreCase(
                booking.getBookingStatus())
                && !"PENDING".equalsIgnoreCase(
                        booking.getBookingStatus())) {

            throw new IllegalArgumentException(
                    "This booking cannot be cancelled. Current status: "
                            + booking.getBookingStatus());
        }

        // 5. Check duplicate cancellation request
        if (userPaymentDao.hasPendingCancellation(
                request.getBookingId())) {

            throw new CancellationAlreadyExistsException(
                    "A cancellation request already exists for this booking");
        }

        // 6. Generate cancellation ID
        String cancellationId =
                generateCancellationId(
                        userPaymentDao.getLatestCancellationId());

        // 7. Prepare cancellation entity
        LocalDateTime now = LocalDateTime.now();

        BookingCancellation cancellation =
                new BookingCancellation();

        cancellation.setCancellationId(cancellationId);
        cancellation.setBookingId(request.getBookingId());
        cancellation.setUserId(request.getUserId());
        cancellation.setCancellationReason(
                request.getCancellationReason().trim());
        cancellation.setCancellationStatus("PENDING");
        cancellation.setCreatedAt(now);
        cancellation.setUpdatedAt(now);

        // 8. Save cancellation request
        userPaymentDao.saveCancellationRequest(cancellation);

        // 9. Prepare response
        CancellationResponse response =
                new CancellationResponse();

        response.setCancellationId(cancellationId);
        response.setBookingId(request.getBookingId());
        response.setUserId(request.getUserId());
        response.setCancellationReason(
                request.getCancellationReason().trim());
        response.setCancellationStatus("PENDING");
        response.setRefundAmount(null);
        response.setRequestedAt(now);
        response.setMessage(
                "Cancellation request submitted successfully. "
                        + "Waiting for admin approval.");

        return response;
    }
    
    
    @Override
    public List<BookingCancellation> getUserCancellationHistory(
            String userId) {

        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException(
                    "User ID is required");
        }

        return userPaymentDao.getUserCancellationHistory(userId);
    }

    private String generateCancellationId(String latestId) {

        int nextNumber = 1;

        if (latestId != null && latestId.startsWith("CSCAN")) {
            nextNumber = Integer.parseInt(
                    latestId.substring(5)) + 1;
        }

        return String.format("CSCAN%03d", nextNumber);
    }
}



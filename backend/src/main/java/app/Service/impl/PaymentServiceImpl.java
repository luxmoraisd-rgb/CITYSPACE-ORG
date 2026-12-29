package app.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;

import app.dao.BookingDao;
import app.dao.BookingHistoryDao;
import app.dao.DeliveryDetailsDao;
import app.dao.PaymentDao;
import app.dto.BookingCartItem;
import app.dto.DeliveryDetailsRequest;
import app.dto.DirectBookingProduct;
import app.dto.PaymentRequest;
import app.dto.PaymentResponse;
import app.exception.PaymentProcessingException;
import app.service.PaymentService;

@Service
public class PaymentServiceImpl implements PaymentService {

    @Autowired
    private PaymentDao paymentDao;

    @Autowired
    private BookingDao bookingDao;

    @Autowired
    private DeliveryDetailsDao deliveryDetailsDao;

    @Autowired(required = false)
    private BookingHistoryDao bookingHistoryDao;

    @Autowired
    private RazorpayClient razorpayClient;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Override
    @Transactional
    public PaymentResponse makePayment(PaymentRequest request) {

        BigDecimal bookingAmount = BigDecimal.ZERO;

        List<BookingCartItem> cartItems = null;
        DirectBookingProduct product = null;

        // -------------------------------------------------
        // 1. DIRECT / CART CHECKOUT
        // -------------------------------------------------

        if ("DIRECT".equalsIgnoreCase(request.getCheckoutType())) {

            // =========================
            // BOOK NOW
            // =========================

            if (request.getProductId() == null
                    || request.getProductId().isBlank()) {

                throw new RuntimeException(
                        "Product ID is required for direct checkout");
            }

            if (request.getQuantity() == null
                    || request.getQuantity() < 1) {

                throw new RuntimeException(
                        "Quantity must be at least 1");
            }

            product =
                    bookingDao.getProductForBooking(
                            request.getProductId());

            if (product == null) {
                throw new RuntimeException(
                        "Product not found");
            }

            if (request.getQuantity()
                    > product.getAvailableQuantity()) {

                throw new RuntimeException(
                        "Requested quantity is not available");
            }

            // Product price � quantity
            bookingAmount =
                    product.getProductPrice()
                            .multiply(
                                    BigDecimal.valueOf(
                                            request.getQuantity()))
                            .setScale(
                                    2,
                                    RoundingMode.HALF_UP);

        } else if ("CART".equalsIgnoreCase(
                request.getCheckoutType())) {

            // =========================
            // ADD TO CART ? CHECKOUT
            // =========================

            cartItems =
                    bookingDao.getCartItemsForBooking(
                            request.getUserId());

            if (cartItems == null
                    || cartItems.isEmpty()) {

                throw new RuntimeException(
                        "Cart is empty");
            }

            for (BookingCartItem item : cartItems) {

                BigDecimal itemTotal =
                        item.getProductPrice()
                                .multiply(
                                        BigDecimal.valueOf(
                                                item.getQuantity()));

                bookingAmount =
                        bookingAmount.add(itemTotal);
            }

            bookingAmount =
                    bookingAmount.setScale(
                            2,
                            RoundingMode.HALF_UP);

        } else {

            throw new RuntimeException(
                    "Invalid checkout type. Use DIRECT or CART");
        }

        // -------------------------------------------------
        // 2. GST CALCULATION
        // -------------------------------------------------

        BigDecimal gstPercentage =
                BigDecimal.valueOf(18);

        BigDecimal gstAmount =
                bookingAmount
                        .multiply(gstPercentage)
                        .divide(
                                BigDecimal.valueOf(100),
                                2,
                                RoundingMode.HALF_UP);

        // -------------------------------------------------
        // 3. CONVENIENCE FEE
        // -------------------------------------------------

        BigDecimal convenienceFee =
                BigDecimal.valueOf(50);

        // -------------------------------------------------
        // 4. FINAL AMOUNT
        // -------------------------------------------------

        BigDecimal totalAmount =
                bookingAmount
                        .add(gstAmount)
                        .add(convenienceFee)
                        .setScale(
                                2,
                                RoundingMode.HALF_UP);

        // -------------------------------------------------
        // 5. GENERATE PAYMENT DETAILS
        // -------------------------------------------------

        String paymentId =
                "PAY-" +
                UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();

        String bookingId =
                "BOOK-" +
                UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();

        String transactionId =
                "TXN-" +
                UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();

        boolean isCod = "COD".equalsIgnoreCase(request.getPaymentMethod())
                || "PAY_AT_VENUE".equalsIgnoreCase(request.getPaymentMethod());
        String bookingStatus = isCod ? "CONFIRMED" : "PENDING";
        String paymentStatus = isCod ? "PENDING" : "CREATED";
        String razorpayOrderId = null;
        long amountInPaise = totalAmount
                .multiply(BigDecimal.valueOf(100))
                .longValueExact();

        if (!isCod) {
            try {
                JSONObject orderRequest = new JSONObject();
                orderRequest.put("amount", amountInPaise);
                orderRequest.put("currency", "INR");
                orderRequest.put("receipt", paymentId);
                orderRequest.put("payment_capture", 1);

                JSONObject notes = new JSONObject();
                notes.put("bookingId", bookingId);
                notes.put("userId", request.getUserId());
                notes.put("category", "STORE");
                notes.put("checkoutType", request.getCheckoutType());
                orderRequest.put("notes", notes);

                Order order = razorpayClient.orders.create(orderRequest);
                razorpayOrderId = order.get("id");
            } catch (RazorpayException e) {
                throw new PaymentProcessingException(
                        "Unable to create Razorpay payment order for store checkout", e);
            }
        }

        // -------------------------------------------------
        // 6. SAVE PAYMENT
        // -------------------------------------------------

        paymentDao.saveStoreOrderPayment(
                paymentId,
                bookingId,
                request.getUserId(),
                razorpayOrderId,
                bookingAmount,
                gstPercentage,
                gstAmount,
                convenienceFee,
                totalAmount,
                request.getPaymentMethod(),
                paymentStatus,
                isCod ? "COD" : request.getCheckoutType().toUpperCase(),
                isCod ? transactionId : null
        );

        // -------------------------------------------------
        // 7. CREATE PARENT BOOKING
        // -------------------------------------------------

        bookingDao.createBookingWithStatus(
                bookingId,
                request.getUserId(),
                totalAmount,
                bookingStatus
        );

        // -------------------------------------------------
        // 8. CREATE BOOKING ITEM(S)
        // -------------------------------------------------

        if ("DIRECT".equalsIgnoreCase(
                request.getCheckoutType())) {

            // -------------------------
            // DIRECT BOOKING
            // -------------------------

            BigDecimal productTotal =
                    product.getProductPrice()
                            .multiply(
                                    BigDecimal.valueOf(
                                            request.getQuantity()))
                            .setScale(
                                    2,
                                    RoundingMode.HALF_UP);

            String bookingItemId =
                    "ITEM-" +
                    UUID.randomUUID()
                            .toString()
                            .substring(0, 8)
                            .toUpperCase();

            bookingDao.createBookingItemWithStatus(
                    bookingItemId,
                    bookingId,
                    product.getProductId(),
                    request.getQuantity(),
                    product.getProductPrice(),
                    productTotal,
                    bookingStatus,
                    request.getUserId()
            );

        } else {

            // -------------------------
            // CART BOOKING
            // -------------------------

            for (BookingCartItem item : cartItems) {

                BigDecimal itemTotal =
                        item.getProductPrice()
                                .multiply(
                                        BigDecimal.valueOf(
                                                item.getQuantity()))
                                .setScale(
                                        2,
                                        RoundingMode.HALF_UP);

                String bookingItemId =
                        "ITEM-" +
                        UUID.randomUUID()
                                .toString()
                                .substring(0, 8)
                                .toUpperCase();

                bookingDao.createBookingItemWithStatus(
                        bookingItemId,
                        bookingId,
                        item.getProductId(),
                        item.getQuantity(),
                        item.getProductPrice(),
                        itemTotal,
                        bookingStatus,
                        request.getUserId()
                );
            }
        }

        // -------------------------------------------------
        // 9. SAVE DELIVERY DETAILS
        // -------------------------------------------------

        DeliveryDetailsRequest deliveryRequest =
                new DeliveryDetailsRequest();

        deliveryRequest.setBookingId(bookingId);

        deliveryRequest.setRecipientName(
                request.getRecipientName());

        deliveryRequest.setPhoneNumber(
                request.getPhoneNumber());

        deliveryRequest.setAddress(
                request.getAddress());

        deliveryRequest.setCity(
                request.getCity());

        deliveryRequest.setState(
                request.getState());

        deliveryRequest.setPincode(
                request.getPincode());

        deliveryDetailsDao.saveDeliveryDetails(
                deliveryRequest,
                request.getUserId()
        );

        // -------------------------------------------------
        // 10. CONFIRM STOCK & CLEAR CART FOR COD IMMEDIATELY
        // -------------------------------------------------

        if (isCod) {
            bookingDao.confirmStoreBooking(bookingId);
            if ("CART".equalsIgnoreCase(request.getCheckoutType())) {
                bookingDao.clearCart(request.getUserId());
            }
            if (bookingHistoryDao != null) {
                try {
                    bookingHistoryDao.insertBookingHistory(bookingId, request.getUserId());
                } catch (Exception ignored) {
                    // Do not fail COD checkout if history snapshot fails
                }
            }
        }

        // -------------------------------------------------
        // 11. PREPARE RESPONSE
        // -------------------------------------------------

        PaymentResponse response =
                new PaymentResponse();

        response.setPaymentId(paymentId);

        response.setBookingId(bookingId);

        response.setRazorpayOrderId(razorpayOrderId);

        response.setRazorpayKeyId(isCod ? null : razorpayKeyId);

        response.setAmount(amountInPaise);

        response.setCurrency("INR");

        response.setBookingAmount(
                bookingAmount);

        response.setGstPercentage(
                gstPercentage);

        response.setGstAmount(
                gstAmount);

        response.setConvenienceFee(
                convenienceFee);

        response.setTotalAmount(
                totalAmount);

        response.setPaymentMethod(
                request.getPaymentMethod());

        response.setPaymentStatus(
                paymentStatus);

        response.setTransactionId(
                isCod ? transactionId : null);

        response.setPaymentDate(
                LocalDateTime.now());

        response.setMessage(
                isCod
                        ? "Order confirmed with Cash on Delivery"
                        : "Razorpay order created");

        return response;
    }
}

 
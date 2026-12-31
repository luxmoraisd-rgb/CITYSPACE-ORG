package app.dao;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import app.dto.BookingCartItem;
import app.dto.DirectBookingProduct;

public interface BookingDao {

    List<BookingCartItem> getCartItemsForBooking(String userId);

    void createBooking(
            String bookingId,
            String userId,
            BigDecimal totalAmount);

    void createBookingWithStatus(
            String bookingId,
            String userId,
            BigDecimal totalAmount,
            String status);

    void createBookingItem(
            String bookingItemId,
            String bookingId,
            String productId,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal totalPrice,
            String userId);

    void createBookingItemWithStatus(
            String bookingItemId,
            String bookingId,
            String productId,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal totalPrice,
            String status,
            String userId);

    void clearCart(String userId);
    
    void updateBookingStatus(String bookingId, String status);

    Optional<Map<String, Object>> findStoreBookingSummary(String bookingId);

    void confirmStoreBooking(String bookingId);

    void cancelStoreBooking(String bookingId);
    
    DirectBookingProduct getProductForBooking(String productId);
}
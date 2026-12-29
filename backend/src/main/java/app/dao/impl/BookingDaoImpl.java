
package app.dao.impl;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.BookingDao;
import app.dto.BookingCartItem;
import app.dto.DirectBookingProduct;

@Repository
public class BookingDaoImpl implements BookingDao {

    // ==========================================
    // JDBC TEMPLATE
    // ==========================================

    @Autowired
    private JdbcTemplate jdbcTemplate;


    // ==========================================
    // SQL QUERIES
    // ==========================================

    @Value("${store.getCartItemsForBooking}")
    private String getCartItemsForBookingQuery;

    @Value("${store.createBooking}")
    private String createBookingQuery;

    @Value("${store.createBookingItem}")
    private String createBookingItemQuery;

    @Value("${store.clearCart}")
    private String clearCartQuery;

    @Value("${store.updateBookingStatus}")
    private String updateBookingStatusQuery;

    @Value("${store.getProductForBooking}")
    private String getProductForBookingQuery;

    @Value("${store.findBookingSummary}")
    private String findBookingSummaryQuery;

    @Value("${store.confirmBooking}")
    private String confirmBookingQuery;

    @Value("${store.confirmBookingItems}")
    private String confirmBookingItemsQuery;

    @Value("${store.getBookingItemsForStock}")
    private String getBookingItemsForStockQuery;

    @Value("${store.decrementProductStock}")
    private String decrementProductStockQuery;

    @Value("${store.cancelPendingBooking}")
    private String cancelPendingBookingQuery;

    @Value("${store.cancelPendingBookingItems}")
    private String cancelPendingBookingItemsQuery;


    // ==========================================
    // GET CART ITEMS FOR BOOKING
    // ==========================================

    @Override
    public List<BookingCartItem> getCartItemsForBooking(String userId) {

        return jdbcTemplate.query(
                getCartItemsForBookingQuery,
                (rs, rowNum) -> {

                    BookingCartItem item = new BookingCartItem();

                    item.setProductId(
                            rs.getString("product_id"));

                    item.setQuantity(
                            rs.getInt("quantity"));

                    item.setProductPrice(
                            rs.getBigDecimal("product_price"));

                    return item;
                },
                userId);
    }


    // ==========================================
    // CREATE PARENT BOOKING
    // ==========================================

    @Override
    public void createBooking(
            String bookingId,
            String userId,
            BigDecimal totalAmount) {

        createBookingWithStatus(bookingId, userId, totalAmount, "CONFIRMED");
    }

    @Override
    public void createBookingWithStatus(
            String bookingId,
            String userId,
            BigDecimal totalAmount,
            String status) {

        jdbcTemplate.update(
                createBookingQuery,
                bookingId,
                userId,
                totalAmount,
                status,
                userId);
    }


    // ==========================================
    // CREATE BOOKING ITEM
    // ==========================================

    @Override
    public void createBookingItem(
            String bookingItemId,
            String bookingId,
            String productId,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal totalPrice,
            String userId) {

        createBookingItemWithStatus(
                bookingItemId,
                bookingId,
                productId,
                quantity,
                unitPrice,
                totalPrice,
                "CONFIRMED",
                userId);
    }

    @Override
    public void createBookingItemWithStatus(
            String bookingItemId,
            String bookingId,
            String productId,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal totalPrice,
            String status,
            String userId) {

        jdbcTemplate.update(
                createBookingItemQuery,
                bookingItemId,
                bookingId,
                productId,
                quantity,
                unitPrice,
                totalPrice,
                status,
                userId);
    }


    // ==========================================
    // CLEAR USER CART
    // ==========================================

    @Override
    public void clearCart(String userId) {

        jdbcTemplate.update(
                clearCartQuery,
                userId);
    }


    // ==========================================
    // UPDATE BOOKING STATUS
    // ==========================================

    @Override
    public void updateBookingStatus(
            String bookingId,
            String status) {

        jdbcTemplate.update(
                updateBookingStatusQuery,
                status,
                bookingId);
    }

    @Override
    public Optional<Map<String, Object>> findStoreBookingSummary(String bookingId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                findBookingSummaryQuery,
                bookingId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    @Override
    public void confirmStoreBooking(String bookingId) {
        jdbcTemplate.update(confirmBookingQuery, bookingId);
        jdbcTemplate.update(confirmBookingItemsQuery, bookingId);

        List<Map<String, Object>> items = jdbcTemplate.queryForList(
                getBookingItemsForStockQuery,
                bookingId);
        for (Map<String, Object> item : items) {
            String productId = (String) item.get("product_id");
            Number qty = (Number) item.get("quantity");
            if (productId != null && qty != null && qty.intValue() > 0) {
                jdbcTemplate.update(
                        decrementProductStockQuery,
                        qty.intValue(),
                        qty.intValue(),
                        productId);
            }
        }
    }

    @Override
    public void cancelStoreBooking(String bookingId) {
        jdbcTemplate.update(cancelPendingBookingQuery, bookingId);
        jdbcTemplate.update(cancelPendingBookingItemsQuery, bookingId);
    }


    // ==========================================
    // GET PRODUCT FOR DIRECT BOOKING
    // ==========================================

    @Override
    public DirectBookingProduct getProductForBooking(String productId) {

        return jdbcTemplate.queryForObject(
                getProductForBookingQuery,
                (rs, rowNum) -> {

                    DirectBookingProduct product =
                            new DirectBookingProduct();

                    product.setProductId(
                            rs.getString("product_id"));

                    product.setProductName(
                            rs.getString("product_name"));

                    product.setProductPrice(
                            rs.getBigDecimal("product_price"));

                    product.setAvailableQuantity(
                            rs.getInt("available_quantity"));

                    return product;
                },
                productId);
    }

}

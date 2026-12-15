
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.StoreCartDao;
import app.dto.StoreCartResponse;

@Repository
public class StoreCartDaoImpl implements StoreCartDao {

    // ==========================================
    // JDBC TEMPLATE
    // ==========================================

    @Autowired
    private JdbcTemplate jdbcTemplate;


    // ==========================================
    // SQL QUERIES
    // ==========================================

    @Value("${store.addToCart}")
    private String addToCartQuery;

    @Value("${store.getCartByUserId}")
    private String getCartByUserIdQuery;

    @Value("${store.updateCartQuantity}")
    private String updateCartQuantityQuery;

    @Value("${store.deleteCartItem}")
    private String deleteCartItemQuery;


    // ==========================================
    // ADD PRODUCT TO CART
    // ==========================================

    @Override
    public void addToCart(
            String userId,
            String productId,
            Integer quantity) {

        jdbcTemplate.update(
                addToCartQuery,
                userId,
                productId,
                quantity);
    }


    // ==========================================
    // GET CART ITEMS BY USER ID
    // ==========================================

    @Override
    public List<StoreCartResponse> getCartByUserId(String userId) {

        return jdbcTemplate.query(
                getCartByUserIdQuery,
                (rs, rowNum) -> {

                    StoreCartResponse response =
                            new StoreCartResponse();

                    response.setCartId(
                            rs.getString("cart_id"));

                    response.setProductId(
                            rs.getString("product_id"));

                    response.setQuantity(
                            rs.getObject("quantity", Integer.class));

                    response.setName(
                            rs.getString("product_name"));

                    response.setPrice(
                            rs.getBigDecimal("product_price"));

                    response.setProductImage(
                            rs.getString("product_image"));

                    response.setAvailableQuantity(
                            rs.getObject("available_quantity", Integer.class));

                    return response;
                },
                userId);
    }


    // ==========================================
    // UPDATE CART QUANTITY
    // ==========================================

    @Override
    public void updateCartQuantity(
            String cartId,
            Integer quantity) {

        jdbcTemplate.update(
                updateCartQuantityQuery,
                quantity,
                cartId);
    }


    // ==========================================
    // DELETE CART ITEM
    // ==========================================

    @Override
    public void deleteCartItem(String cartId) {

        jdbcTemplate.update(
                deleteCartItemQuery,
                cartId);
    }

}

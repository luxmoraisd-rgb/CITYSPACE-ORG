package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.WishlistDao;
import app.dto.WishlistDto;
import app.entity.Wishlist;
import app.mapper.WishlistRowMapper;

@Repository
public class WishlistDaoimpl implements WishlistDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private WishlistRowMapper wishlistRowMapper;

    @Value("${wishlist.addWishlist}")
    private String addWishlistQuery;

    @Value("${wishlist.getWishlist}")
    private String getWishlistQuery;

    @Value("${wishlist.userExists}")
    private String userExistsQuery;

    @Value("${wishlist.exists}")
    private String wishlistExistsQuery;

    @Value("${wishlist.deleteWishlist}")
    private String deleteWishlistQuery;

    @Value("${wishlist.count}")
    private String wishlistCountQuery;

    @Override
    public Wishlist addWishlist(Wishlist wishlist) {

        jdbcTemplate.update(
                addWishlistQuery,
                wishlist.getWishlistId(),
                wishlist.getUserId(),
                wishlist.getEventId(),
                wishlist.getCreatedAt(),
                wishlist.getCreatedBy()
        );

        return wishlist;
    }

    @Override
    public List<WishlistDto> getWishlist(String userId) {

        return jdbcTemplate.query(
                getWishlistQuery,
                wishlistRowMapper,
                userId
        );
    }

    @Override
    public int deleteWishlist(String userId, String eventId) {

        return jdbcTemplate.update(
                deleteWishlistQuery,
                userId,
                eventId
        );
    }

    @Override
    public boolean userExists(String userId) {

        Integer count = jdbcTemplate.queryForObject(
                userExistsQuery,
                Integer.class,
                userId
        );

        return count != null && count > 0;
    }

    @Override
    public boolean wishlistExists(String userId, String eventId) {

        Integer count = jdbcTemplate.queryForObject(
                wishlistExistsQuery,
                Integer.class,
                userId,
                eventId
        );

        return count != null && count > 0;
    }

    @Override
    public int getLastWishlistNumber() {

        Integer count = jdbcTemplate.queryForObject(
                wishlistCountQuery,
                Integer.class
        );

        return count != null ? count : 0;
    }
}
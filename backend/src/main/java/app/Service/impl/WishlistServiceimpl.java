package app.service.impl;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.WishlistDao;
import app.dto.WishlistDto;
import app.entity.Wishlist;
import app.exception.WishlistException;
import app.service.WishlistService;

@Service
public class WishlistServiceimpl implements WishlistService {

    @Autowired
    private WishlistDao wishlistDao;

    @Override
    public Wishlist addWishlist(Wishlist wishlist) {

        if (wishlist == null) {
            throw new WishlistException("Wishlist data is required");
        }

        if (wishlist.getUserId() == null
                || wishlist.getUserId().trim().isEmpty()) {

            throw new WishlistException("User ID is required");
        }

        if (wishlist.getEventId() == null
                || wishlist.getEventId().trim().isEmpty()) {

            throw new WishlistException("Event ID is required");
        }

        if (!wishlistDao.userExists(wishlist.getUserId())) {
            throw new WishlistException("User does not exist");
        }

        if (wishlistDao.wishlistExists(
                wishlist.getUserId(),
                wishlist.getEventId())) {

            throw new WishlistException(
                    "Event already exists in wishlist");
        }

        // Generate Wishlist ID
        String wishlistId =
                "CSWL" + String.format("%03d", wishlistDao.getLastWishlistNumber() + 1);

        wishlist.setWishlistId(wishlistId);

        // Set audit fields
        wishlist.setCreatedBy("SYSTEM");
        wishlist.setCreatedAt(LocalDateTime.now());

        // Save Wishlist through DAO
        wishlistDao.addWishlist(wishlist);

        return wishlist;
    }

    @Override
    public List<WishlistDto> getWishlist(String userId) {

        if (userId == null || userId.trim().isEmpty()) {
            throw new WishlistException("User ID is required");
        }

        return wishlistDao.getWishlist(userId);
    }

    @Override
    public int deleteWishlist(String userId, String eventId) {

        if (userId == null || userId.trim().isEmpty()) {
            throw new WishlistException("User ID is required");
        }

        if (eventId == null || eventId.trim().isEmpty()) {
            throw new WishlistException("Event ID is required");
        }

        if (!wishlistDao.userExists(userId)) {
            throw new WishlistException("User does not exist");
        }

        if (!wishlistDao.wishlistExists(userId, eventId)) {
            throw new WishlistException(
                    "Wishlist entry does not exist");
        }

        return wishlistDao.deleteWishlist(userId, eventId);
    }
}
package app.dao;

import java.util.List;

import app.dto.WishlistDto;
import app.entity.Wishlist;

public interface WishlistDao {

    Wishlist addWishlist(Wishlist wishlist);

    List<WishlistDto> getWishlist(String userId);

    int deleteWishlist(String userId, String eventId);

    boolean userExists(String userId);

    boolean wishlistExists(String userId, String eventId);

    int getLastWishlistNumber();
}
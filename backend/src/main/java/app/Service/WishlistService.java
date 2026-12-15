package app.service;

import java.util.List;

import app.dto.WishlistDto;
import app.entity.Wishlist;

public interface WishlistService {

    Wishlist addWishlist(Wishlist wishlist);

    List<WishlistDto> getWishlist(String userId);

    int deleteWishlist(String userId, String eventId);
}
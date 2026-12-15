package app.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import app.dto.WishlistDto;
import app.entity.Wishlist;
import app.service.WishlistService;

@RestController
@RequestMapping("/api/user")
public class WishlistController {

    @Autowired
    private WishlistService wishlistService;

    @PostMapping("/add/wishlist")
    public Wishlist addWishlist(@RequestBody Wishlist wishlist) {

        return wishlistService.addWishlist(wishlist);
    }

    @GetMapping("/wishlist/detail")
    public List<WishlistDto> getWishlist(
            @RequestParam String userId) {

        return wishlistService.getWishlist(userId);
    }

    @DeleteMapping("/delete/wishlist")
    public String deleteWishlist(
            @RequestParam String userId,
            @RequestParam String eventId) {

        int result = wishlistService.deleteWishlist(userId, eventId);

        if (result > 0) {
            return "Wishlist removed successfully";
        }

        return "Wishlist item not found";
    }
}
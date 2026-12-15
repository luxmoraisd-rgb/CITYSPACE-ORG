package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.WishlistDto;

@Component
public class WishlistRowMapper implements RowMapper<WishlistDto> {

    @Override
    public WishlistDto mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        WishlistDto wishlist = new WishlistDto();

        wishlist.setUserId(rs.getString("user_id"));
        wishlist.setEventId(rs.getString("id"));

        wishlist.setName(rs.getString("name"));
        wishlist.setLocation(rs.getString("location"));
        wishlist.setImage(rs.getString("image"));
        wishlist.setPrice(rs.getBigDecimal("price"));

        wishlist.setCategoryName(rs.getString("category_name"));
        wishlist.setDate(rs.getString("date"));
        wishlist.setDescription(rs.getString("description"));
        wishlist.setStatus(rs.getString("status"));

        double rating = rs.getDouble("rating");

        wishlist.setRating(rs.wasNull() ? null : rating);

        return wishlist;
    }
}
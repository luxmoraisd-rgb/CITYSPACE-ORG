
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.entity.Banner;

public class BannerRowMapper implements RowMapper<Banner> {

    @Override
    public Banner mapRow(ResultSet rs, int rowNum) throws SQLException {

        Banner banner = new Banner();

        banner.setId(rs.getString("id"));
        banner.setTitle(rs.getString("title"));
        banner.setDescription(rs.getString("description"));
        banner.setImageUrl(rs.getString("image_url"));
        banner.setLink(rs.getString("link"));

        boolean active = rs.getBoolean("active");

        banner.setActive(
            rs.wasNull() ? null : active
        );

        banner.setDisplayOrder(
            rs.getObject("display_order", Integer.class)
        );

        return banner;
    }
}

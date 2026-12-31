package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Activity;

@Component
public class ActivityRowMapper implements RowMapper<Activity> {

    @Override
    public Activity mapRow(ResultSet rs, int rowNum) throws SQLException {

        Activity activity = new Activity();

        activity.setId(rs.getString("id"));
        try {
            activity.setVendorId(rs.getString("vendor_id"));
        } catch (SQLException ignored) {
            // Optional vendor_id column when not present in legacy schemas or mocks
        }
        activity.setName(rs.getString("name"));
        activity.setCategory(rs.getString("category"));
        activity.setDescription(rs.getString("description"));
        activity.setVenue(rs.getString("venue"));
        activity.setLocation(rs.getString("location"));

        activity.setPrice(rs.getBigDecimal("price"));

        if (rs.getDate("date") != null) {
            activity.setDate(rs.getDate("date").toLocalDate());
        }

        activity.setDay(rs.getString("day"));
        activity.setImage(rs.getString("image"));

        // Rating and reviews
        activity.setRating(rs.getBigDecimal("rating"));

        int reviewCount = rs.getInt("review_count");
        activity.setReviewCount(
                rs.wasNull() ? null : reviewCount);

        // Activity additional details
        activity.setTags(rs.getString("tags"));
        activity.setDistance(rs.getBigDecimal("distance"));
        activity.setDuration(rs.getString("duration"));
        activity.setBadge(rs.getString("badge"));
        activity.setBadgeColor(rs.getString("badge_color"));

        int days = rs.getInt("days");
        activity.setDays(rs.wasNull() ? null : days);

        return activity;
    }
}
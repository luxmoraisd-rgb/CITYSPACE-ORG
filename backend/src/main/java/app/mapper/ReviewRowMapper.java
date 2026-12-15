package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Review;



@Component
public class ReviewRowMapper
        implements RowMapper<Review> {

    @Override
    public Review mapRow(
            ResultSet rs,
            int rowNum) throws SQLException {

        Review review = new Review();

        review.setReviewId(rs.getString("review_id"));
        review.setId(rs.getString("id"));
        review.setUserId(rs.getString("user_id"));
        review.setUserName(rs.getString("user_name"));
        review.setRating(rs.getObject("rating", Double.class));
        review.setReviewComment(rs.getString("review_comment"));

        if (rs.getTimestamp("created_at") != null) {
            review.setCreatedAt(
                    rs.getTimestamp("created_at").toLocalDateTime()
            );
        }

        review.setCreatedBy(rs.getString("created_by"));


        return review;
    }
}

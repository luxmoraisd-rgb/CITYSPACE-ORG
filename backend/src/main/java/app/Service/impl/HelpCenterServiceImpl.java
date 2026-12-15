
package app.service.impl;

import java.sql.Timestamp;
import java.util.Arrays;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import app.dto.HelpCenterResponse;
import app.dto.ContactSupportRequest;
import app.dto.SupportRequestResponse;
import app.service.HelpCenterService;

@Service
public class HelpCenterServiceImpl implements HelpCenterService {

    private final JdbcTemplate jdbcTemplate;

    public HelpCenterServiceImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // GET FAQs
    @Override
    public List<HelpCenterResponse> getAllFAQs() {

        return Arrays.asList(
            new HelpCenterResponse(
                1,
                "How can I book a sports venue?",
                "Select a venue, choose your preferred date and time slot, and confirm your booking."
            ),
            new HelpCenterResponse(
                2,
                "How can I cancel my booking?",
                "Go to My Bookings, select your booking and choose Cancel."
            ),
            new HelpCenterResponse(
                3,
                "How can I contact support?",
                "Submit your query through the Contact Support section."
            ),
            new HelpCenterResponse(
                4,
                "How can I update my profile?",
                "Go to Settings and select Profile to update your details."
            ),
            new HelpCenterResponse(
                5,
                "How can I check my booking status?",
                "Open My Bookings to view your booking status."
            )
        );
    }

    // POST Contact Support
    @Override
    public String submitSupportRequest(ContactSupportRequest request) {

        String sql = """
            INSERT INTO support_requests
            (user_id, name, email, subject, message, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'OPEN', CURRENT_TIMESTAMP)
            """;

        int rows = jdbcTemplate.update(
            sql,
            request.getUserId(),
            request.getName(),
            request.getEmail(),
            request.getSubject(),
            request.getMessage()
        );

        if (rows > 0) {
            return "Support request submitted successfully";
        }

        throw new RuntimeException("Unable to submit support request");
    }

    // GET User Support Requests
    @Override
    public List<SupportRequestResponse> getUserSupportRequests(String userId) {

        String sql = """
            SELECT id, user_id, name, email, subject,
                   message, status, created_at
            FROM support_requests
            WHERE user_id = ?
            ORDER BY created_at DESC
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> {

            Timestamp timestamp = rs.getTimestamp("created_at");

            return new SupportRequestResponse(
                rs.getInt("id"),
                rs.getString("user_id"),
                rs.getString("name"),
                rs.getString("email"),
                rs.getString("subject"),
                rs.getString("message"),
                rs.getString("status"),
                timestamp != null ? timestamp.toLocalDateTime() : null
            );
        }, userId);
    }
}

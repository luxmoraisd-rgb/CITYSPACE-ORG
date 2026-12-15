
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.UserTicket;

@Component
public class UserTicketRowMapper implements RowMapper<UserTicket> {

    @Override
    public UserTicket mapRow(
            ResultSet rs,
            int rowNum) throws SQLException {

        UserTicket ticket = new UserTicket();

        ticket.setTicketId(rs.getString("ticket_id"));

        // Database id column represents userId
        ticket.setUserId(rs.getString("id"));

        ticket.setTitle(rs.getString("title"));

        ticket.setDescription(rs.getString("description"));

        ticket.setPriority(rs.getString("priority"));

        ticket.setAttachment(rs.getString("attachment"));

        ticket.setStatus(rs.getString("status"));

        Timestamp createdAt = rs.getTimestamp("created_at");

        if (createdAt != null) {
            ticket.setCreatedAt(createdAt.toLocalDateTime());
        }

        ticket.setCreatedBy(rs.getString("created_by"));

        Timestamp updatedAt = rs.getTimestamp("updated_at");

        if (updatedAt != null) {
            ticket.setUpdatedAt(updatedAt.toLocalDateTime());
        }

        ticket.setUpdatedBy(rs.getString("updated_by"));

        return ticket;
    }
}

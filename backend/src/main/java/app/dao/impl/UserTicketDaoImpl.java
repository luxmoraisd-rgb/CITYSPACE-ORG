
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserTicketDao;
import app.entity.UserTicket;
import app.mapper.UserTicketRowMapper;

@Repository
public class UserTicketDaoImpl implements UserTicketDao {

    private final JdbcTemplate jdbcTemplate;
    private final UserTicketRowMapper rowMapper;

    @Value("${user.ticket.exists_duplicate}")
    private String existsDuplicateSql;

    @Value("${user.ticket.next_number}")
    private String nextNumberSql;

    @Value("${user.ticket.register}")
    private String registerSql;

    @Value("${user.ticket.list}")
    private String ticketListSql;

    @Value("${user.ticket.get_by_id}")
    private String getTicketByIdSql;

    public UserTicketDaoImpl(
            JdbcTemplate jdbcTemplate,
            UserTicketRowMapper rowMapper) {

        this.jdbcTemplate = jdbcTemplate;
        this.rowMapper = rowMapper;
    }

    @Override
    public boolean existsDuplicateTicket(
            String userId,
            String title,
            String description) {

        Integer count = jdbcTemplate.queryForObject(
                existsDuplicateSql,
                Integer.class,
                userId,
                title,
                description);

        return count != null && count > 0;
    }

    @Override
    public int getNextTicketNumber(String prefix) {

        Integer nextNumber = jdbcTemplate.queryForObject(
                nextNumberSql,
                Integer.class,
                prefix);

        return nextNumber == null ? 1 : nextNumber;
    }

    @Override
    public int registerTicket(UserTicket ticket) {

        return jdbcTemplate.update(
                registerSql,
                ticket.getTicketId(),
                ticket.getUserId(),
                ticket.getTitle(),
                ticket.getDescription(),
                ticket.getPriority(),
                ticket.getAttachment(),
                ticket.getCreatedAt(),
                ticket.getCreatedBy(),
                ticket.getUpdatedAt(),
                ticket.getUpdatedBy(),
                ticket.getStatus());
    }

    @Override
    public List<UserTicket> getTicketList(String userId) {

        return jdbcTemplate.query(
                ticketListSql,
                rowMapper,
                userId);
    }

    @Override
    public UserTicket getTicketById(
            String ticketId,
            String userId) {

        List<UserTicket> tickets = jdbcTemplate.query(
                getTicketByIdSql,
                rowMapper,
                ticketId,
                userId);

        return tickets.isEmpty() ? null : tickets.get(0);
    }
}

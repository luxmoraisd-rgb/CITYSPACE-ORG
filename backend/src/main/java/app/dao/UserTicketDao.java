
package app.dao;

import java.util.List;

import app.entity.UserTicket;

public interface UserTicketDao {

    boolean existsDuplicateTicket(
            String userId,
            String title,
            String description);

    int getNextTicketNumber(String prefix);

    int registerTicket(UserTicket ticket);

    List<UserTicket> getTicketList(String userId);

    UserTicket getTicketById(
            String ticketId,
            String userId);
}

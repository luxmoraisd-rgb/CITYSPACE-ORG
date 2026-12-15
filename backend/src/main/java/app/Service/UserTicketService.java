
package app.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import app.dto.UserTicketRequestDto;
import app.dto.UserTicketResponseDto;
import app.entity.UserTicket;

public interface UserTicketService {

    UserTicketResponseDto registerTicket(
            UserTicketRequestDto request,
            List<MultipartFile> attachments);

    List<UserTicket> getTicketList(String userId);

    UserTicket getTicketById(
            String ticketId,
            String userId);
}

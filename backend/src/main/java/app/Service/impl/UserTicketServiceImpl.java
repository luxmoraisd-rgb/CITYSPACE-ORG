
package app.service.impl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import app.dao.UserTicketDao;
import app.dto.UserTicketRequestDto;
import app.dto.UserTicketResponseDto;
import app.entity.UserTicket;
import app.exception.Ticketraiseexception;
import app.service.UserTicketService;
import app.util.GoogleDriveImplementation;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class UserTicketServiceImpl implements UserTicketService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private static final String TICKET_PREFIX = "CSHSTKT_USR";

    private final UserTicketDao userTicketDao;
    private final GoogleDriveImplementation googleDriveImplementation;
    private final ObjectMapper objectMapper;

    public UserTicketServiceImpl(
            UserTicketDao userTicketDao,
            GoogleDriveImplementation googleDriveImplementation,
            ObjectMapper objectMapper) {

        this.userTicketDao = userTicketDao;
        this.googleDriveImplementation = googleDriveImplementation;
        this.objectMapper = objectMapper;
    }

    // =========================================
    // POST - REGISTER USER TICKET
    // =========================================

    @Override
    public UserTicketResponseDto registerTicket(
            UserTicketRequestDto request,
            List<MultipartFile> attachments) {

        // 1. Validate request

        if (request == null) {
            throw new IllegalArgumentException(
                    "Ticket request is required");
        }

        String userId = request.getUserId();

        validateUserId(userId);

        userId = userId.trim();

        if (request.getTitle() == null
                || request.getTitle().isBlank()) {

            throw new IllegalArgumentException(
                    "Title is required");
        }

        if (request.getDescription() == null
                || request.getDescription().isBlank()) {

            throw new IllegalArgumentException(
                    "Description is required");
        }

        if (request.getPriority() == null
                || !(request.getPriority().equalsIgnoreCase("HIGH")
                || request.getPriority().equalsIgnoreCase("MEDIUM")
                || request.getPriority().equalsIgnoreCase("LOW"))) {

            throw new IllegalArgumentException(
                    "Priority must be High, Medium, or Low");
        }

        // 2. Validate attachments

        List<MultipartFile> validAttachments = new ArrayList<>();

        if (attachments != null) {

            for (MultipartFile attachment : attachments) {

                if (attachment == null || attachment.isEmpty()) {
                    continue;
                }

                if (attachment.getSize() > MAX_FILE_SIZE) {
                    throw new IllegalArgumentException(
                            "Each attachment must not exceed 5 MB");
                }

                if (attachment.getOriginalFilename() == null
                        || attachment.getOriginalFilename().isBlank()) {

                    throw new IllegalArgumentException(
                            "Attachment filename is required");
                }

                validAttachments.add(attachment);
            }
        }

        // 3. Prepare ticket details

        String title = request.getTitle().trim();

        String description = request.getDescription().trim();

        String priority = request.getPriority()
                .trim()
                .toUpperCase();

        // 4. Check duplicate ticket

        boolean alreadyExists =
                userTicketDao.existsDuplicateTicket(
                        userId,
                        title,
                        description);

        if (alreadyExists) {
            throw new Ticketraiseexception(
                    "You have already submitted this complaint");
        }

        // 5. Generate User ticket ID

        int nextNumber =
                userTicketDao.getNextTicketNumber(TICKET_PREFIX);

        String ticketId = TICKET_PREFIX
                + String.format("%03d", nextNumber);

        // 6. Create User ticket entity

        UserTicket ticket = new UserTicket();

        ticket.setTicketId(ticketId);
        ticket.setUserId(userId);
        ticket.setTitle(title);
        ticket.setDescription(description);
        ticket.setPriority(priority);
        ticket.setStatus("ACTIVE");

        // 7. Set audit details in ServiceImpl

        LocalDateTime currentTime = LocalDateTime.now();

        ticket.setCreatedAt(currentTime);
        ticket.setCreatedBy(userId);

        ticket.setUpdatedAt(currentTime);
        ticket.setUpdatedBy(userId);

        // 8. Upload attachments to Google Drive

        if (!validAttachments.isEmpty()) {

            List<String> attachmentUrls =
                    googleDriveImplementation.uploadEventImages(
                            userId,
                            "Tickets",
                            ticketId,
                            validAttachments);

            // 9. Convert attachment URLs into JSON

            try {

                String attachmentJson =
                        objectMapper.writeValueAsString(
                                attachmentUrls);

                ticket.setAttachment(attachmentJson);

            } catch (Exception e) {

                throw new RuntimeException(
                        "Failed to process ticket attachment URLs",
                        e);
            }
        }

        // 10. Save ticket in database

        int rowsInserted =
                userTicketDao.registerTicket(ticket);

        if (rowsInserted != 1) {
            throw new RuntimeException(
                    "User ticket could not be saved");
        }

        // 11. Prepare response

        UserTicketResponseDto response =
                new UserTicketResponseDto();

        response.setMessage(
                "Ticket submitted successfully");

        response.setTicketId(ticketId);

        response.setStatus(ticket.getStatus());

        return response;
    }

    // =========================================
    // GET - USER TICKET LIST
    // =========================================

    @Override
    public List<UserTicket> getTicketList(String userId) {

        validateUserId(userId);

        return userTicketDao.getTicketList(userId.trim());
    }

    // =========================================
    // GET - USER TICKET BY ID
    // =========================================

    @Override
    public UserTicket getTicketById(
            String ticketId,
            String userId) {

        if (ticketId == null || ticketId.isBlank()) {
            throw new IllegalArgumentException(
                    "Ticket ID is required");
        }

        validateUserId(userId);

        UserTicket ticket = userTicketDao.getTicketById(
                ticketId.trim(),
                userId.trim());

        if (ticket == null) {
            throw new IllegalArgumentException(
                    "Ticket not found for this user");
        }

        return ticket;
    }

    // =========================================
    // VALIDATE USER ID
    // =========================================

    private void validateUserId(String userId) {

        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException(
                    "User ID is required");
        }

        if (!userId.trim().toUpperCase().startsWith("USR")) {
            throw new IllegalArgumentException(
                    "Only User IDs are allowed");
        }
    }
}

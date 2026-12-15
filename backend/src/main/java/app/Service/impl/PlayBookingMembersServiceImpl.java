
package app.Service.impl;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.PlayBookingMembersDao;
import app.dto.PlayBookingMembersRequestDto;
import app.dto.PlayBookingMembersResponseDto;
import app.entity.PlayBookingMembers;
import app.Service.PlayBookingMembersService;

@Service
@Transactional
public class PlayBookingMembersServiceImpl implements PlayBookingMembersService {

    private final PlayBookingMembersDao bookingMembersDao;

    public PlayBookingMembersServiceImpl(
            PlayBookingMembersDao bookingMembersDao) {
        this.bookingMembersDao = bookingMembersDao;
    }

    // Get all booking members
    @Override
    @Transactional(readOnly = true)
    public List<PlayBookingMembersResponseDto> getAllBookingMembers() {

        return bookingMembersDao.getAllBookingMembers()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Get booking member by ID
    @Override
    @Transactional(readOnly = true)
    public PlayBookingMembersResponseDto getBookingMembersById(Long id) {

        validateId(id);

        PlayBookingMembers member =
                bookingMembersDao.getBookingMembersById(id);

        return member != null ? convertToResponse(member) : null;
    }

    // Get members by booking ID
    @Override
    @Transactional(readOnly = true)
    public List<PlayBookingMembersResponseDto> getBookingMembersByBookingId(
            Long bookingId) {

        validateId(bookingId);

        return bookingMembersDao
                .getBookingMembersByBookingId(bookingId)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Create booking member
    @Override
    public PlayBookingMembersResponseDto createBookingMember(
            PlayBookingMembersRequestDto request) {

        validateRequest(request);

        int generatedId = bookingMembersDao.save(request);

        PlayBookingMembers member =
                bookingMembersDao.getBookingMembersById((long) generatedId);

        return member != null ? convertToResponse(member) : null;
    }

    // Update booking member
    @Override
    public PlayBookingMembersResponseDto updateBookingMember(
            Long id, PlayBookingMembersRequestDto request) {

        validateId(id);
        validateRequest(request);

        PlayBookingMembers existing =
                bookingMembersDao.getBookingMembersById(id);

        if (existing == null) {
            return null;
        }

        bookingMembersDao.update(id, request);

        PlayBookingMembers updated =
                bookingMembersDao.getBookingMembersById(id);

        return updated != null ? convertToResponse(updated) : null;
    }

    // Delete booking member
    @Override
    public boolean deleteBookingMember(Long id) {

        validateId(id);

        return bookingMembersDao.delete(id) > 0;
    }

    // Convert Entity to Response DTO
    private PlayBookingMembersResponseDto convertToResponse(
            PlayBookingMembers member) {

        PlayBookingMembersResponseDto response =
                new PlayBookingMembersResponseDto();

        response.setId(member.getId());
        response.setBookingId(member.getBookingId());
        response.setNumberOfPlayers(member.getNumberOfPlayers());

        return response;
    }

    // Validate ID
    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "Valid ID is required");
        }
    }

    // Validate request
    private void validateRequest(PlayBookingMembersRequestDto request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Booking members request is required");
        }

        if (request.getBookingId() == null
                || request.getBookingId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid booking ID is required");
        }

        if (request.getNumberOfPlayers() == null
                || request.getNumberOfPlayers() <= 0) {
            throw new IllegalArgumentException(
                    "Number of players must be positive");
        }
    }
}

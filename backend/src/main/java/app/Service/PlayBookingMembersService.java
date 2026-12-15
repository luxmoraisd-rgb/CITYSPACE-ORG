
package app.Service;

import java.util.List;

import app.dto.PlayBookingMembersRequestDto;
import app.dto.PlayBookingMembersResponseDto;

public interface PlayBookingMembersService {

    List<PlayBookingMembersResponseDto> getAllBookingMembers();

    PlayBookingMembersResponseDto getBookingMembersById(Long id);

    List<PlayBookingMembersResponseDto> getBookingMembersByBookingId(
            Long bookingId);

    PlayBookingMembersResponseDto createBookingMember(
            PlayBookingMembersRequestDto request);

    PlayBookingMembersResponseDto updateBookingMember(
            Long id, PlayBookingMembersRequestDto request);

    boolean deleteBookingMember(Long id);
}

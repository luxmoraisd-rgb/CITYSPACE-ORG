
package app.dao;

import java.util.List;

import app.dto.PlayBookingMembersRequestDto;
import app.entity.PlayBookingMembers;

public interface PlayBookingMembersDao {

    List<PlayBookingMembers> getAllBookingMembers();

    PlayBookingMembers getBookingMembersById(Long id);

    List<PlayBookingMembers> getBookingMembersByBookingId(Long bookingId);

    int save(PlayBookingMembersRequestDto request);

    int update(Long id, PlayBookingMembersRequestDto request);

    int delete(Long id);
    
}

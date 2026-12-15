
package app.dao;

import java.util.List;

import app.dto.UserBookingSettingsResponse;

public interface UserBookingSettingsDao {

    List<UserBookingSettingsResponse> getBookingsByUserId(
            String userId);
}

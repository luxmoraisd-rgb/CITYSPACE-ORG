
package app.service;

import java.util.List;

import app.dto.UserBookingSettingsResponse;

public interface UserBookingSettingsService {

    List<UserBookingSettingsResponse> getBookingsByUserId(
            String userId);
}

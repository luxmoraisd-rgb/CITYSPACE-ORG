package app.service.impl;

import app.dao.UserSettingsDao;
import app.dto.UserSettingsRequest;
import app.dto.UserSettingsResponse;
import app.entity.UserSettings;
import app.service.UserSettingsService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserSettingsServiceImpl implements UserSettingsService {

    private final UserSettingsDao userSettingsDao;

    public UserSettingsServiceImpl(UserSettingsDao userSettingsDao) {
        this.userSettingsDao = userSettingsDao;
    }

    @Override
    public UserSettingsResponse getProfile(String userId) {

        UserSettings user = userSettingsDao.getProfile(userId);

        if (user == null) {
            throw new RuntimeException("User profile not found");
        }

        return mapToResponse(user);
    }

    @Override
    @Transactional
    public UserSettingsResponse updateProfile(
            String userId,
            UserSettingsRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Request cannot be empty");
        }

        String name = request.getName() == null
                ? "" : request.getName().trim();

        String email = request.getEmail() == null
                ? "" : request.getEmail().trim();

        if (name.isEmpty()) {
            throw new IllegalArgumentException("Name is required");
        }

        if (email.isEmpty()
                || !email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
            throw new IllegalArgumentException("Valid email is required");
        }

        UserSettings existingUser = userSettingsDao.getProfile(userId);

        if (existingUser == null) {
            throw new RuntimeException("User profile not found");
        }

        if (userSettingsDao.emailExists(email, userId)) {
            throw new IllegalArgumentException(
                    "Email address is already registered"
            );
        }

        userSettingsDao.updateProfile(userId, name, email);

        UserSettings updatedUser = userSettingsDao.getProfile(userId);

        return mapToResponse(updatedUser);
    }

    private UserSettingsResponse mapToResponse(UserSettings user) {

        return new UserSettingsResponse(
                user.getId(),
                user.getName(),
                user.getEmail()
        );
    }
}
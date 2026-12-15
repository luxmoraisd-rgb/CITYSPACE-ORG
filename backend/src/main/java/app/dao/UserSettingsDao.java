package app.dao;

import app.entity.UserSettings;

public interface UserSettingsDao {

    UserSettings getProfile(String userId);

    boolean updateProfile(String userId, String name, String email);

    boolean emailExists(String email, String userId);
}
package app.util;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.extensions.java6.auth.oauth2.AuthorizationCodeInstalledApp;
import com.google.api.client.extensions.jetty.auth.oauth2.LocalServerReceiver;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
import com.google.api.client.googleapis.auth.oauth2.GoogleClientSecrets;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.InputStreamContent;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.client.util.store.FileDataStoreFactory;

import com.google.api.services.drive.Drive;
import com.google.api.services.drive.DriveScopes;
import com.google.api.services.drive.model.File;
import com.google.api.services.drive.model.Permission;

@Component
public class GoogleDriveImplementation {

    private static final String APPLICATION_NAME = "CitySpace";

    private static final GsonFactory JSON_FACTORY =
            GsonFactory.getDefaultInstance();

    private static final List<String> SCOPES =
            Collections.singletonList(DriveScopes.DRIVE);

    private final Drive driveService;

    public GoogleDriveImplementation() throws Exception {
        // Google OAuth commented out so backend starts without browser auth
        // this.driveService = createDriveService();
        this.driveService = null;

        System.out.println("GoogleDriveImplementation constructor called (Google OAuth disabled)");
    }
    

    // =====================================================
    // CREATE GOOGLE DRIVE SERVICE
    // =====================================================

    private Drive createDriveService() throws Exception {

        System.out.println("========== GOOGLE OAUTH DEBUG START ==========");

        java.io.File tokenDirectory = new java.io.File("tokens");

        System.out.println("Working directory: "
                + System.getProperty("user.dir"));

        System.out.println("Token directory path: "
                + tokenDirectory.getAbsolutePath());

        System.out.println("Token directory exists: "
                + tokenDirectory.exists());

        System.out.println("Loading credentials.json...");

        InputStream inputStream = getClass()
                .getClassLoader()
                .getResourceAsStream("credentials.json");

        if (inputStream == null) {
            throw new IllegalStateException(
                    "credentials.json not found in src/main/resources");
        }

        GoogleClientSecrets clientSecrets;

        try (InputStreamReader reader = new InputStreamReader(
                inputStream, java.nio.charset.StandardCharsets.UTF_8)) {
            clientSecrets = GoogleClientSecrets.load(JSON_FACTORY, reader);
        }

        System.out.println("credentials.json loaded successfully.");

        var httpTransport =
                GoogleNetHttpTransport.newTrustedTransport();

        GoogleAuthorizationCodeFlow flow =
                new GoogleAuthorizationCodeFlow.Builder(
                        httpTransport,
                        JSON_FACTORY,
                        clientSecrets,
                        SCOPES)
                        .setDataStoreFactory(
                                new FileDataStoreFactory(tokenDirectory))
                        .setAccessType("offline")
                        .build();

        System.out.println("Checking for saved OAuth credentials...");

        var credential = flow.loadCredential("user");

        if (credential != null) {
            System.out.println("Saved OAuth credential FOUND.");
            System.out.println("Refresh token present: "
                    + (credential.getRefreshToken() != null));
        } else {
            System.out.println("No saved OAuth credential found.");
        }

        System.out.println("Starting authorization flow...");

        LocalServerReceiver receiver =
                new LocalServerReceiver.Builder()
                        .setPort(8888)
                        .build();

        Credential authorizedCredential =
                new AuthorizationCodeInstalledApp(flow, receiver)
                        .authorize("user");

        System.out.println("Authorization flow returned.");
        System.out.println("Refresh token present after authorization: "
                + (authorizedCredential.getRefreshToken() != null));

        return new Drive.Builder(
                httpTransport,
                JSON_FACTORY,
                authorizedCredential)
                .setApplicationName(APPLICATION_NAME)
                .build();
    }

    // =====================================================
    // EXISTING FEATURE: UPLOAD EVENT IMAGES
    // Do not remove this method; existing event uploads use it.
    // =====================================================

    public List<String> uploadEventImages(
            String vendorId,
            String categoryName,
            String eventId,
            List<MultipartFile> images) {

        if (images == null || images.isEmpty()) {
            return new ArrayList<>();
        }

        if (driveService == null) {
            throw new IllegalStateException("Google Drive is disabled (Google OAuth is commented out).");
        }

        try {
            String citySpaceFolderId =
                    findOrCreateFolder("CitySpace", null);

            String vendorFolderId =
                    findOrCreateFolder(vendorId, citySpaceFolderId);

            String categoryFolderId =
                    findOrCreateFolder(categoryName, vendorFolderId);

            String eventFolderId =
                    findOrCreateFolder(eventId, categoryFolderId);

            List<String> imageUrls = new ArrayList<>();

            for (MultipartFile image : images) {
                if (image == null || image.isEmpty()) {
                    continue;
                }

                imageUrls.add(
                        uploadSingleFile(image, eventFolderId));
            }

            return imageUrls;

        } catch (Exception e) {
            throw new RuntimeException(
                    "Failed to upload event images", e);
        }
    }

    // =====================================================
    // NEW FEATURE: UPLOAD MULTIPLE TICKET ATTACHMENTS
    // Creates: CitySpace / Tickets / Ticket ID
    // =====================================================

    public List<String> uploadTicketAttachments(
            String ticketId,
            List<MultipartFile> attachments) {

        List<String> attachmentUrls = new ArrayList<>();

        if (attachments == null || attachments.isEmpty()) {
            return attachmentUrls;
        }

        if (driveService == null) {
            throw new IllegalStateException("Google Drive is disabled (Google OAuth is commented out).");
        }

        if (ticketId == null || ticketId.isBlank()) {
            throw new IllegalArgumentException(
                    "Ticket ID is required for attachment upload");
        }

        try {
            String citySpaceFolderId =
                    findOrCreateFolder("CitySpace", null);

            String ticketsFolderId =
                    findOrCreateFolder(
                            "Tickets", citySpaceFolderId);

            String ticketFolderId =
                    findOrCreateFolder(
                            ticketId, ticketsFolderId);

            for (MultipartFile attachment : attachments) {

                if (attachment == null || attachment.isEmpty()) {
                    continue;
                }

                if (attachment.getSize() > 5L * 1024 * 1024) {
                    throw new IllegalArgumentException(
                            "Each attachment must not exceed 5 MB");
                }

                attachmentUrls.add(
                        uploadSingleFile(attachment, ticketFolderId));
            }

            return attachmentUrls;

        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException(
                    "Failed to upload ticket attachments", e);
        }
    }

    // =====================================================
    // FIND OR CREATE GOOGLE DRIVE FOLDER
    // =====================================================

    private String findOrCreateFolder(
            String folderName,
            String parentFolderId) throws IOException {

        if (folderName == null || folderName.isBlank()) {
            throw new IllegalArgumentException(
                    "Google Drive folder name cannot be empty");
        }

        String escapedName = escape(folderName);

        String query =
                "name = '" + escapedName + "' " +
                "and mimeType = 'application/vnd.google-apps.folder' " +
                (parentFolderId == null
                        ? "and 'root' in parents "
                        : "and '" + parentFolderId + "' in parents ") +
                "and trashed = false";

        List<File> folders =
                driveService.files()
                        .list()
                        .setQ(query)
                        .setSpaces("drive")
                        .setFields("files(id,name)")
                        .execute()
                        .getFiles();

        if (folders != null && !folders.isEmpty()) {
            return folders.get(0).getId();
        }

        File folder = new File();
        folder.setName(folderName);
        folder.setMimeType(
                "application/vnd.google-apps.folder");

        if (parentFolderId != null) {
            folder.setParents(
                    Collections.singletonList(parentFolderId));
        }

        File createdFolder =
                driveService.files()
                        .create(folder)
                        .setFields("id,name")
                        .execute();

        return createdFolder.getId();
    }

    // =====================================================
    // UPLOAD ONE FILE AND RETURN ITS GOOGLE DRIVE URL
    // Used by event images and ticket attachments.
    // =====================================================

    private String uploadSingleFile(
            MultipartFile file,
            String parentFolderId) throws IOException {

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            originalName = "attachment";
        }

        // Avoid duplicate file names in Google Drive.
        String safeName =
                UUID.randomUUID() + "_" +
                Paths.get(originalName).getFileName().toString();

        File fileMetadata = new File();
        fileMetadata.setName(safeName);
        fileMetadata.setParents(
                Collections.singletonList(parentFolderId));

        String contentType = file.getContentType();

        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }

        try (InputStream inputStream = file.getInputStream()) {

            InputStreamContent mediaContent =
                    new InputStreamContent(
                            contentType, inputStream);

            File uploadedFile =
                    driveService.files()
                            .create(fileMetadata, mediaContent)
                            .setFields("id,name")
                            .execute();

            // Allows anyone with the link to read the file.
            // Use restricted permissions if attachments are private.
            Permission permission = new Permission();
            permission.setType("anyone");
            permission.setRole("reader");

            driveService.permissions()
                    .create(uploadedFile.getId(), permission)
                    .execute();

            return "https://drive.google.com/uc?export=view&id="
                    + uploadedFile.getId();
        }
    }

    // =====================================================
    // ESCAPE GOOGLE DRIVE QUERY STRING
    // =====================================================

    private String escape(String value) {
        return value.replace("\\", "\\\\")
                .replace("'", "\\'");
    }
}
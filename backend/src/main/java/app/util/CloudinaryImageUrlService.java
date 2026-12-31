package app.util;

import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import com.cloudinary.Cloudinary;

@Component
public class CloudinaryImageUrlService {

    private static final Logger log =
            LoggerFactory.getLogger(CloudinaryImageUrlService.class);

    private static final Set<String> DELIVERY_TYPES =
            Set.of("upload", "private", "authenticated");

    private final Cloudinary cloudinary;
    private final long signedUrlTtlSeconds;

    public CloudinaryImageUrlService(
            Cloudinary cloudinary,
            @Value("${cloudinary.signed-url-ttl-seconds:3600}")
            long signedUrlTtlSeconds) {
        this.cloudinary = cloudinary;
        this.signedUrlTtlSeconds = signedUrlTtlSeconds > 0
                ? signedUrlTtlSeconds
                : 3600L;
    }

    public List<String> toSignedUrls(List<String> storedUrls) {
        if (storedUrls == null) {
            return null;
        }
        List<String> signedUrls = new ArrayList<>(storedUrls.size());
        for (String storedUrl : storedUrls) {
            signedUrls.add(toSignedUrl(storedUrl));
        }
        return signedUrls;
    }

    public String toSignedUrl(String storedUrl) {
        if (!StringUtils.hasText(storedUrl)) {
            return storedUrl;
        }

        String trimmedUrl = storedUrl.trim();
        CloudinaryAsset asset = parseAsset(trimmedUrl);
        if (asset == null || "upload".equals(asset.deliveryType())) {
            return trimmedUrl;
        }

        if (!hasCredentials()) {
            log.warn(
                    "Cloudinary credentials are not configured; returning stored URL as-is."
            );
            return trimmedUrl;
        }

        long expiresAt = Instant.now().getEpochSecond()
                + signedUrlTtlSeconds;
        Map<String, Object> options = Map.of(
                "resource_type", "image",
                "type", asset.deliveryType(),
                "expires_at", expiresAt,
                "attachment", false
        );
        String format = StringUtils.hasText(asset.format())
                ? asset.format()
                : "";
        try {
            return cloudinary.privateDownload(
                    asset.publicId(),
                    format,
                    options
            );
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Failed to sign a private Cloudinary dining image URL.",
                    exception
            );
        }
    }

    private static CloudinaryAsset parseAsset(String url) {
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException exception) {
            return null;
        }

        if (!"res.cloudinary.com".equalsIgnoreCase(uri.getHost())) {
            return null;
        }

        String rawPath = uri.getPath();
        if (!StringUtils.hasText(rawPath)) {
            return null;
        }
        String[] segments = rawPath.substring(1).split("/");
        if (segments.length < 4 || !"image".equalsIgnoreCase(segments[1])) {
            return null;
        }

        String deliveryType = segments[2].toLowerCase(Locale.ROOT);
        if (!DELIVERY_TYPES.contains(deliveryType)) {
            return null;
        }

        int index = 3;
        if (index < segments.length
                && segments[index].startsWith("s--")
                && segments[index].endsWith("--")) {
            index++;
        }
        if (index < segments.length && segments[index].matches("v\\d+")) {
            index++;
        }
        if (index >= segments.length) {
            return null;
        }

        StringBuilder publicId = new StringBuilder();
        for (int i = index; i < segments.length; i++) {
            if (publicId.length() > 0) {
                publicId.append('/');
            }
            publicId.append(segments[i]);
        }

        String value = publicId.toString();
        int lastSlash = value.lastIndexOf('/');
        int lastDot = value.lastIndexOf('.');
        String format = "";
        if (lastDot > lastSlash) {
            format = value.substring(lastDot + 1).toLowerCase(Locale.ROOT);
            value = value.substring(0, lastDot);
        }
        if (!StringUtils.hasText(value)) {
            return null;
        }
        return new CloudinaryAsset(deliveryType, value, format);
    }

    private boolean hasCredentials() {
        return cloudinary != null
                && cloudinary.config != null
                && StringUtils.hasText(cloudinary.config.cloudName)
                && StringUtils.hasText(cloudinary.config.apiKey)
                && StringUtils.hasText(cloudinary.config.apiSecret);
    }

    private record CloudinaryAsset(
            String deliveryType,
            String publicId,
            String format) {
    }
}

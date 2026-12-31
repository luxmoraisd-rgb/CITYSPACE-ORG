package app.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

class CloudinaryImageUrlServiceTest {

    @Test
    void signsPrivateCloudinaryUrlsAndPreservesPublicOrExternalUrls() {
        Cloudinary cloudinary = new Cloudinary(
                ObjectUtils.asMap(
                        "cloud_name", "demo",
                        "api_key", "test-key",
                        "api_secret", "test-secret",
                        "secure", true
                )
        );
        CloudinaryImageUrlService service =
                new CloudinaryImageUrlService(cloudinary, 3600);

        String signedUrl = service.toSignedUrl(
                "https://res.cloudinary.com/demo/image/private/v123/menu/dish.jpg"
        );

        assertTrue(signedUrl.contains("signature="));
        assertEquals(
                "https://res.cloudinary.com/demo/image/upload/menu/dish.jpg",
                service.toSignedUrl(
                        "https://res.cloudinary.com/demo/image/upload/menu/dish.jpg"
                )
        );
        assertEquals(
                "https://example.com/dish.jpg",
                service.toSignedUrl("https://example.com/dish.jpg")
        );
    }

    @Test
    void preservesPrivateUrlWhenCloudinaryCredentialsAreMissing() {
        Cloudinary unconfiguredCloudinary = new Cloudinary(
                ObjectUtils.asMap(
                        "cloud_name", "",
                        "api_key", "",
                        "api_secret", "",
                        "secure", true
                )
        );
        CloudinaryImageUrlService service =
                new CloudinaryImageUrlService(unconfiguredCloudinary, 3600);

        String preSignedPrivateUrl =
                "https://res.cloudinary.com/demo/image/private/s--sig--/v123/menu/dish.jpg";

        assertEquals(
                preSignedPrivateUrl,
                service.toSignedUrl(preSignedPrivateUrl)
        );
    }
}

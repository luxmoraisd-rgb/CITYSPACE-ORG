
package app.configuration;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Component
public class JwtUtil {

    private static final String SECRET_KEY =
            "CitySpaceSecretKeyForJwtTokenGeneration2026MustBeLongEnough";

    // Normal login: 10 hours
    private static final long NORMAL_EXPIRATION_TIME =
            1000L * 60 * 60 * 10;

    // Remember Me: 7 days
    private static final long REMEMBER_ME_EXPIRATION_TIME =
            1000L * 60 * 60 * 24 * 7;

    private SecretKey getSigningKey() {

        return Keys.hmacShaKeyFor(
                SECRET_KEY.getBytes(StandardCharsets.UTF_8)
        );
    }

    // Existing method: normal 10-hour login
    public String generateToken(
            String email,
            String role,
            Long authId) {

        return generateToken(email, role, authId, false);
    }

    // New method: supports Remember Me
    public String generateToken(
            String email,
            String role,
            Long authId,
            boolean rememberMe) {

        Map<String, Object> claims = new HashMap<>();

        claims.put("role", role);
        claims.put("authId", authId);
        claims.put("rememberMe", rememberMe);

        long expirationTime = rememberMe
                ? REMEMBER_ME_EXPIRATION_TIME
                : NORMAL_EXPIRATION_TIME;

        return Jwts.builder()
                .claims(claims)
                .subject(email)
                .issuedAt(new Date())
                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                        + expirationTime
                        )
                )
                .signWith(getSigningKey())
                .compact();
    }

    public String extractEmail(String token) {

        return extractAllClaims(token).getSubject();
    }

    public String extractRole(String token) {

        return (String) extractAllClaims(token).get("role");
    }

    public Long extractAuthId(String token) {

        Object authId = extractAllClaims(token).get("authId");

        if (authId instanceof Number) {
            return ((Number) authId).longValue();
        }

        return null;
    }

    public Date extractExpiration(String token) {

        return extractAllClaims(token).getExpiration();
    }

    public boolean isTokenExpired(String token) {

        return extractExpiration(token).before(new Date());
    }

    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(
            String token,
            String email) {

        String extractedEmail = extractEmail(token);

        return extractedEmail.equals(email)
                && !isTokenExpired(token);
    }
}

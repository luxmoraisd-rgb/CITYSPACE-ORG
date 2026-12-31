package app.configuration;

import java.util.List;
import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.core.annotation.Order;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173"
        ));
        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        );
        configuration.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    @Order(1)
    public SecurityFilterChain authSecurityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .securityMatcher("/api/auth/**")
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(auth -> auth
                .anyRequest().permitAll()
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            );

        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain applicationSecurityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/activities", "/api/activities/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/home/banners", "/api/home/banners/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/events", "/api/events/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/artists", "/api/artists/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/event-artists", "/api/event-artists/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/sports-categories", "/api/sports-categories/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/play-venues", "/api/play-venues/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/play-events", "/api/play-events/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/time-slots", "/api/time-slots/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/banners", "/api/banners/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/games", "/api/games/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/booking-members", "/api/booking-members/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/booking-confirmations", "/api/booking-confirmations/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/play/bookings/vendor/*/availability").permitAll()
                .requestMatchers("/api/play-bookings", "/api/play-bookings/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/home").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/search").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/category").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/list").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/{id}").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/diningevent/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/dining/**").permitAll()
                .requestMatchers("/api/user/booking/dining/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/store/cart/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/user/store/booking/history/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/user/store/**").permitAll()
                .requestMatchers("/api/user/store/review", "/api/user/store/review/**", "/api/user/review", "/api/user/review/**", "/api/user/reviews/**").permitAll()
                .requestMatchers("/api/user/coupon/**").permitAll()
                .requestMatchers("/api/user/wishlist/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user/notifications", "/api/user/notifications/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/user-settings/about", "/api/user-settings/terms", "/api/user-settings/privacy").permitAll()
                .requestMatchers("/api/help-support", "/api/help-support/**").permitAll()
                .anyRequest().authenticated()
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            );

        return http.build();
    }
}
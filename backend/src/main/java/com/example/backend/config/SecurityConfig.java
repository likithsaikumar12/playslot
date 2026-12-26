package com.example.backend.config;

import com.example.backend.security.JwtService;
import com.example.backend.security.JwtAuthenticationFilter;
import com.example.backend.repository.UserRepository;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

        @Bean
        public PasswordEncoder passwordEncoder() {

                return new BCryptPasswordEncoder();
        }

        @Bean
        public SecurityFilterChain securityFilterChain(
                        HttpSecurity http,
                        JwtService jwtService,
                        UserRepository userRepository,
                        @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}") String allowedOrigins)
                        throws Exception {

                JwtAuthenticationFilter jwtFilter = new JwtAuthenticationFilter(
                                jwtService,
                                userRepository);

                http
                                .cors(cors -> cors.configurationSource(corsSource(allowedOrigins)))

                                .csrf(csrf -> csrf.disable())

                                .sessionManagement(session -> session.sessionCreationPolicy(
                                                SessionCreationPolicy.STATELESS))

                                .exceptionHandling(ex -> ex

                                                .authenticationEntryPoint(
                                                                (request, response, exception) -> response
                                                                                .sendError(401))

                                                .accessDeniedHandler(
                                                                (request, response, exception) -> response
                                                                                .sendError(403)))

                                .authorizeHttpRequests(auth -> auth

                                                .dispatcherTypeMatchers(
                                                                DispatcherType.ERROR)
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/auth/register",
                                                                "/api/auth/login")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/sports",
                                                                "/api/sports/**")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/venues",
                                                                "/api/venues/**")
                                                .permitAll()

                                                .requestMatchers(
                                                                "/api/sports",
                                                                "/api/sports/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers("/api/admin/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/owner/slots")
                                                .denyAll()

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/owner/slots/**")
                                                .denyAll()

                                                .requestMatchers(
                                                                "/api/owner/**")
                                                .hasRole("OWNER")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/player/bookings")
                                                .denyAll()

                                                .requestMatchers(
                                                                "/api/player/**")
                                                .hasRole("PLAYER")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/auth/me")
                                                .authenticated()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/account/profile")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/account/profile")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/account/password")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/account/avatar")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/account/avatar")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/account/avatar")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/account/preferences")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/account/preferences")
                                                .hasAnyRole("PLAYER", "OWNER", "ADMIN")

                                                .anyRequest()
                                                .denyAll())

                                .addFilterBefore(
                                                jwtFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }

        private CorsConfigurationSource corsSource(String configuredOrigins) {
                List<String> origins = Arrays.stream(configuredOrigins.split(","))
                                .map(String::trim)
                                .filter(origin -> !origin.isEmpty())
                                .distinct()
                                .toList();

                if (origins.isEmpty()) {
                        throw new IllegalArgumentException("Configure at least one frontend CORS origin");
                }
                for (String origin : origins) {
                        URI uri = URI.create(origin);
                        if (!("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))
                                        || uri.getHost() == null
                                        || origin.contains("*")
                                        || uri.getRawUserInfo() != null
                                        || !uri.getRawPath().isEmpty()
                                        || uri.getRawQuery() != null
                                        || uri.getRawFragment() != null) {
                                throw new IllegalArgumentException(
                                                "CORS origins must be exact HTTP(S) origins without a path or trailing slash");
                        }
                }

                CorsConfiguration config = new CorsConfiguration();
                config.setAllowedOrigins(origins);
                config.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
                config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
                config.setAllowCredentials(false);
                config.setMaxAge(3600L);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
                source.registerCorsConfiguration("/api/**", config);
                return source;
        }
}

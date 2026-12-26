package com.example.backend.service;

import com.example.backend.dto.AccountPreferencesRequest;
import com.example.backend.dto.AccountPreferencesResponse;
import com.example.backend.entity.User;
import com.example.backend.repository.UserRepository;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountPreferencesService {

    private final UserRepository userRepository;
    private final JdbcTemplate jdbc;

    public AccountPreferencesService(UserRepository userRepository, JdbcTemplate jdbc) {
        this.userRepository = userRepository;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public AccountPreferencesResponse getOwnPreferences(String email) {
        return readByUserId(requireEnabledUser(email).getId());
    }

    @Transactional
    public AccountPreferencesResponse updateOwnPreferences(
            String email, AccountPreferencesRequest request) {

        Long userId = requireEnabledUser(email).getId();

        // MariaDB/MySQL upsert prevents duplicate rows if two settings saves overlap.
        // Only optional email preferences are editable, never the user's role or status.
        jdbc.update("""
                INSERT INTO account_preferences (user_id, activity_emails, product_updates)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE activity_emails = VALUES(activity_emails),
                                        product_updates = VALUES(product_updates)
                """, userId, request.activityEmails(), request.productUpdates());

        return readByUserId(userId);
    }

    // Reusable for the upcoming email module; callers must already be authorized
    // to access the intended user. This method is not exposed to arbitrary ID input by the API.
    @Transactional(readOnly = true)
    public AccountPreferencesResponse readByUserId(Long userId) {
        List<AccountPreferencesResponse> rows = jdbc.query("""
                SELECT activity_emails, product_updates
                FROM account_preferences
                WHERE user_id = ?
                """, (rs, rowNum) -> new AccountPreferencesResponse(
                rs.getBoolean("activity_emails"), rs.getBoolean("product_updates")), userId);

        // Existing users need no backfill and optional communication is off by default.
        return rows.isEmpty() ? new AccountPreferencesResponse(false, false) : rows.get(0);
    }

    private User requireEnabledUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account has been disabled");
        }
        return user;
    }
}

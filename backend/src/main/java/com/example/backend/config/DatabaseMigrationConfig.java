package com.example.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Configuration
public class DatabaseMigrationConfig {

    private static final Set<String> EXPECTED_TABLES = Set.of(
            "account_preferences", "bookings", "payments", "schedule_overrides",
            "slots", "sports", "users", "venues", "venue_schedules");

    @Bean
    public FlywayMigrationStrategy playSlotMigrationStrategy(
            @Value("${app.database.adopt-existing:false}") boolean adoptExisting) {
        return flyway -> {
            // Never silently baseline arbitrary nonempty databases.
            if (flyway.getConfiguration().isBaselineOnMigrate()) {
                throw new IllegalStateException("Disable spring.flyway.baseline-on-migrate. Use the guarded adoption command.");
            }

            if (adoptExisting) {
                boolean needsBaseline;
                try (Connection connection = flyway.getConfiguration().getDataSource().getConnection()) {
                    Set<String> tables = rows(connection, """
                            SELECT TABLE_NAME FROM information_schema.TABLES
                            WHERE TABLE_SCHEMA = DATABASE()
                            """, result -> result.getString(1));
                    needsBaseline = !tables.contains("flyway_schema_history");
                    if (needsBaseline) {
                        if (!tables.equals(EXPECTED_TABLES)) {
                            throw new IllegalStateException("Existing schema table names do not match the Phase 16D export. "
                                    + "Adoption refused. Expected " + EXPECTED_TABLES + "; found " + tables
                                    + ". For a fresh database run without -AdoptExistingDatabase.");
                        }
                        verify(connection);
                    }
                } catch (SQLException | IOException ex) {
                    throw new IllegalStateException("Cannot verify the existing database. Adoption refused.", ex);
                }

                if (needsBaseline) {
                    // V1 describes the already-existing tables. Only V2 and later run.
                    flyway.baseline();
                }
            }
            // On a fresh database Flyway runs V1 and V2; on subsequent starts only pending migrations.
            flyway.migrate();
        };
    }

    private void verify(Connection connection) throws SQLException, IOException {
        Set<String> columns = rows(connection, """
                SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
                FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
                """, r -> r.getString(1) + "|" + r.getString(2) + "|"
                + r.getString(3).toLowerCase(Locale.ROOT) + "|" + r.getString(4) + "|"
                + (r.getString(5).toLowerCase(Locale.ROOT).contains("auto_increment") ? "YES" : "NO"));
        check("columns", columns, expected("columns.txt"));

        Set<String> indexes = rows(connection, """
                SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
                FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE()
                """, r -> r.getString(1) + "|" + r.getString(2).toLowerCase(Locale.ROOT) + "|"
                + r.getInt(3) + "|" + r.getInt(4) + "|" + r.getString(5));
        check("indexes", indexes, expected("indexes.txt"));

        Set<String> foreignKeys = rows(connection, """
                SELECT k.TABLE_NAME, k.CONSTRAINT_NAME, k.COLUMN_NAME,
                       k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME, r.DELETE_RULE
                FROM information_schema.KEY_COLUMN_USAGE k
                JOIN information_schema.REFERENTIAL_CONSTRAINTS r
                  ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
                 AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
                 AND r.TABLE_NAME = k.TABLE_NAME
                WHERE k.TABLE_SCHEMA = DATABASE() AND k.REFERENCED_TABLE_NAME IS NOT NULL
                """, r -> r.getString(1) + "|" + r.getString(2).toLowerCase(Locale.ROOT) + "|"
                + r.getString(3) + "|" + r.getString(4) + "|" + r.getString(5) + "|"
                + ("NO ACTION".equalsIgnoreCase(r.getString(6)) ? "RESTRICT" : r.getString(6)));
        check("foreign keys", foreignKeys, expected("foreign_keys.txt"));
    }

    private static Set<String> expected(String file) throws IOException {
        ClassPathResource resource = new ClassPathResource("db/adoption/" + file);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                resource.getInputStream(), StandardCharsets.UTF_8))) {
            return reader.lines().filter(line -> !line.isBlank())
                    .collect(Collectors.toCollection(TreeSet::new));
        }
    }

    private static void check(String kind, Set<String> found, Set<String> expected) {
        if (!found.equals(expected)) {
            Set<String> missing = new TreeSet<>(expected);
            missing.removeAll(found);
            Set<String> unexpected = new TreeSet<>(found);
            unexpected.removeAll(expected);
            throw new IllegalStateException("Database adoption refused: mismatched " + kind
                    + ". Missing: " + missing + "; unexpected: " + unexpected
                    + ". Keep your existing data and provide the error for review.");
        }
    }

    @FunctionalInterface
    private interface RowFormatter {
        String format(ResultSet row) throws SQLException;
    }

    private static Set<String> rows(Connection connection, String query, RowFormatter format) throws SQLException {
        Set<String> values = new TreeSet<>();
        try (Statement statement = connection.createStatement(); ResultSet result = statement.executeQuery(query)) {
            while (result.next()) values.add(format.format(result));
        }
        return values;
    }
}

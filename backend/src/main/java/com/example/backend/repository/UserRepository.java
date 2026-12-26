package com.example.backend.repository;

import com.example.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;

import java.util.Optional;

import java.util.List;
import com.example.backend.enums.Role;


public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole(Role role);

    List<User> findByRoleAndApproved(Role role, boolean approved);


    // A targeted write avoids overwriting account permissions or password fields.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update User u set u.fullName = :fullName, u.phone = :phone, "
            + "u.updatedAt = :updatedAt where u.email = :email and u.enabled = true")
    int updateOwnProfile(
            @Param("email") String email,
            @Param("fullName") String fullName,
            @Param("phone") String phone,
            @Param("updatedAt") LocalDateTime updatedAt);

    // Compare the previous hash so simultaneous password changes cannot overwrite each other.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update User u set u.password = :newHash, u.updatedAt = :updatedAt "
            + "where u.id = :id and u.password = :oldHash and u.enabled = true")
    int updateOwnPassword(
            @Param("id") Long id,
            @Param("oldHash") String oldHash,
            @Param("newHash") String newHash,
            @Param("updatedAt") LocalDateTime updatedAt);
}

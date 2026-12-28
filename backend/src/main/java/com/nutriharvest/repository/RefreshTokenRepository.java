package com.nutriharvest.repository;

import com.nutriharvest.entity.EmailVerificationToken;
import com.nutriharvest.entity.PasswordResetToken;
import com.nutriharvest.entity.RefreshToken;
import com.nutriharvest.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.revoked = TRUE WHERE rt.user = :user AND rt.revoked = FALSE")
    int revokeAllByUser(@Param("user") User user);
}

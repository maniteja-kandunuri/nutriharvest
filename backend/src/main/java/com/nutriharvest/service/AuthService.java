package com.nutriharvest.service;

import com.nutriharvest.config.AppProperties;
import com.nutriharvest.dto.AuthDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.mapper.DtoMapper;
import com.nutriharvest.repository.*;
import com.nutriharvest.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EmailVerificationTokenRepository verificationTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final EmailNotificationService emailService;
    private final AppProperties properties;
    private final DtoMapper mapper;

    public AuthService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       EmailVerificationTokenRepository verificationTokenRepository,
                       PasswordResetTokenRepository resetTokenRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       EmailNotificationService emailService,
                       AppProperties properties,
                       DtoMapper mapper) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.emailService = emailService;
        this.properties = properties;
        this.mapper = mapper;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "An account with this email already exists.");
        }
        Role customerRole = roleRepository.findByName("ROLE_CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("ROLE_CUSTOMER missing"));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setMobileNumber(req.mobileNumber() != null ? req.mobileNumber().trim() : null);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setEnabled(true);
        user.setEmailVerified(false);
        user.setRoles(Set.of(customerRole));
        user = userRepository.save(user);

        String rawVerify = jwtService.generateOpaqueToken();
        EmailVerificationToken vt = new EmailVerificationToken();
        vt.setUser(user);
        vt.setTokenHash(jwtService.sha256(rawVerify));
        vt.setExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
        verificationTokenRepository.save(vt);

        String verifyUrl = properties.getFrontendUrl() + "/verify-email?token=" + rawVerify;
        emailService.sendRawHtml(user.getEmail(), "Verify your NutriHarvest email",
                "<h2>Welcome to NutriHarvest</h2><p>Please verify your email address:</p><p><a href=\"" + verifyUrl + "\">Verify Email</a></p>");

        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, req.password()));
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password."));
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshRequest req) {
        String hash = jwtService.sha256(req.refreshToken().trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN", "Session expired. Please sign in again."));
        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN", "Session expired. Please sign in again.");
        }
        User user = existing.getUser();
        if (!user.isEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled.");
        }
        existing.setRevoked(true);
        refreshTokenRepository.save(existing);
        return issueTokens(user);
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) return;
        String hash = jwtService.sha256(refreshToken.trim());
        refreshTokenRepository.findByTokenHash(hash).ifPresent(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional
    public AuthDtos.MessageResponse forgotPassword(AuthDtos.ForgotPasswordRequest req) {
        String email = req.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            String raw = jwtService.generateOpaqueToken();
            PasswordResetToken prt = new PasswordResetToken();
            prt.setUser(user);
            prt.setTokenHash(jwtService.sha256(raw));
            prt.setExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
            resetTokenRepository.save(prt);

            String resetUrl = properties.getFrontendUrl() + "/reset-password?token=" + raw;
            emailService.sendRawHtml(user.getEmail(), "Reset your NutriHarvest password",
                    "<h2>Password Reset</h2><p>Use the link below to set a new password (valid for 1 hour):</p><p><a href=\"" + resetUrl + "\">Reset Password</a></p>");
        });
        return new AuthDtos.MessageResponse("If an account exists for that email, a password reset link has been sent.");
    }

    @Transactional
    public AuthDtos.MessageResponse resetPassword(AuthDtos.ResetPasswordRequest req) {
        String hash = jwtService.sha256(req.token().trim());
        PasswordResetToken prt = resetTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Password reset link is invalid or expired."));
        if (prt.getUsedAt() != null || prt.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Password reset link is invalid or expired.");
        }
        User user = prt.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        prt.setUsedAt(Instant.now());
        resetTokenRepository.save(prt);
        refreshTokenRepository.revokeAllByUser(user);
        return new AuthDtos.MessageResponse("Your password has been updated. Please sign in with your new password.");
    }

    @Transactional
    public AuthDtos.MessageResponse verifyEmail(AuthDtos.VerifyEmailRequest req) {
        String hash = jwtService.sha256(req.token().trim());
        EmailVerificationToken vt = verificationTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Verification link is invalid or expired."));
        if (vt.getUsedAt() != null || vt.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Verification link is invalid or expired.");
        }
        User user = vt.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);
        vt.setUsedAt(Instant.now());
        verificationTokenRepository.save(vt);
        return new AuthDtos.MessageResponse("Email verified successfully.");
    }

    @Transactional
    public void changePassword(UUID userId, AuthDtos.ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PASSWORD", "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUser(user);
    }

    @Transactional
    public AuthDtos.UserDto updateProfile(UUID userId, AuthDtos.UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        user.setFullName(req.fullName().trim());
        user.setMobileNumber(req.mobileNumber() != null ? req.mobileNumber().trim() : null);
        return mapper.toUserDto(userRepository.save(user));
    }

    public AuthDtos.UserDto getUserDto(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        return mapper.toUserDto(user);
    }

    private AuthDtos.AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user);
        String rawRefresh = jwtService.generateOpaqueToken();
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(jwtService.sha256(rawRefresh));
        rt.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        refreshTokenRepository.save(rt);
        return new AuthDtos.AuthResponse(access, rawRefresh, jwtService.getAccessExpirationMs(), mapper.toUserDto(user));
    }
}

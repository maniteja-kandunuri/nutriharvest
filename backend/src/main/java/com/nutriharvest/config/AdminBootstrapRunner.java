package com.nutriharvest.config;

import com.nutriharvest.entity.Role;
import com.nutriharvest.entity.User;
import com.nutriharvest.repository.RoleRepository;
import com.nutriharvest.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

/**
 * Bootstraps the initial ADMIN account strictly from environment variables
 * when no ADMIN user exists yet. Never hardcodes credentials.
 */
@Component
public class AdminBootstrapRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final AppProperties properties;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminBootstrapRunner(AppProperties properties, UserRepository userRepository,
                                RoleRepository roleRepository, PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = properties.getAdminBootstrap().getEmail();
        String password = properties.getAdminBootstrap().getPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.info("No ADMIN_BOOTSTRAP_EMAIL/PASSWORD configured; skipping admin bootstrap.");
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                .orElseThrow(() -> new IllegalStateException("ROLE_ADMIN missing from roles table"));
        User admin = new User();
        admin.setFullName(properties.getAdminBootstrap().getName());
        admin.setEmail(email.trim().toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setEnabled(true);
        admin.setEmailVerified(true);
        admin.setRoles(Set.of(adminRole));
        userRepository.save(admin);
        log.info("Bootstrapped initial ADMIN account for {}", admin.getEmail());
    }
}

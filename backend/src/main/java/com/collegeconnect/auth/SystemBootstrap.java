package com.collegeconnect.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Bootstraps only essential system roles and, if no administrator exists yet,
 * the initial Admin account configured via environment / .env credentials.
 * No dummy academic or student data is ever created here.
 */
@Component
public class SystemBootstrap implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SystemBootstrap.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AdminProfileRepository adminProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminFullName;
    private final String adminDesignation;

    public SystemBootstrap(
            RoleRepository roleRepository,
            UserRepository userRepository,
            AdminProfileRepository adminProfileRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.admin-email:}") String adminEmail,
            @Value("${app.bootstrap.admin-password:}") String adminPassword,
            @Value("${app.bootstrap.admin-full-name:System Administrator}") String adminFullName,
            @Value("${app.bootstrap.admin-designation:Academic Administrator}") String adminDesignation) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.adminProfileRepository = adminProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminFullName = adminFullName;
        this.adminDesignation = adminDesignation;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ensureRole(RoleName.ROLE_STUDENT);
        Role adminRole = ensureRole(RoleName.ROLE_ADMIN);
        ensureRole(RoleName.ROLE_FACULTY);

        if (userRepository.existsByRolesName(RoleName.ROLE_ADMIN)) {
            return;
        }

        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("No ADMIN account exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env or environment.");
            return;
        }

        User admin = new User();
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setFullName(adminFullName.trim());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.getRoles().add(adminRole);
        admin = userRepository.save(admin);

        AdminProfile profile = new AdminProfile();
        profile.setUser(admin);
        profile.setDesignation(adminDesignation.trim());
        adminProfileRepository.save(profile);

        log.info("Bootstrapped initial administrator account: {}", admin.getEmail());
    }

    private Role ensureRole(RoleName name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.save(role);
        });
    }
}

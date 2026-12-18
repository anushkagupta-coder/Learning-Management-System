package com.collegeconnect.auth;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.Semester;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.common.exception.ApiException;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RegisterStudentRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 3, max = 40) String rollNumber,
            Long departmentId,
            Long semesterId
    ) {}

    public record UserSummaryDto(
            Long id,
            String email,
            String fullName,
            List<String> roles,
            String rollNumber,
            Long departmentId,
            String departmentName,
            Long semesterId,
            Integer semesterNumber,
            Integer xpPoints,
            Integer currentLevel,
            String designation
    ) {}

    public record AuthResponse(String token, UserSummaryDto user) {}

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final AdminProfileRepository adminProfileRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            StudentProfileRepository studentProfileRepository,
            AdminProfileRepository adminProfileRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.adminProfileRepository = adminProfileRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registerStudent(RegisterStudentRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        String normalizedRoll = req.rollNumber().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (studentProfileRepository.existsByRollNumberIgnoreCase(normalizedRoll)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this roll number already exists");
        }

        Role studentRole = roleRepository.findByName(RoleName.ROLE_STUDENT)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Student role not initialized"));

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.getRoles().add(studentRole);
        user = userRepository.save(user);

        Department department = req.departmentId() != null
                ? departmentRepository.findById(req.departmentId())
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid department"))
                : null;
        Semester semester = req.semesterId() != null
                ? semesterRepository.findById(req.semesterId())
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid semester"))
                : null;

        StudentProfile profile = new StudentProfile();
        profile.setUser(user);
        profile.setRollNumber(normalizedRoll);
        profile.setDepartment(department);
        profile.setSemester(semester);
        studentProfileRepository.save(profile);

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String token = jwtService.generateToken(userDetails);
        return new AuthResponse(token, toSummary(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse loginWithRequiredRole(LoginRequest req, RoleName requiredRole) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password()));
        CustomUserDetails userDetails = (CustomUserDetails) auth.getPrincipal();

        boolean hasRole = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(requiredRole.name()));
        if (!hasRole) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    requiredRole == RoleName.ROLE_ADMIN
                            ? "Admin portal access requires an administrator account"
                            : "Student portal access requires a student account");
        }

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User account not found"));

        String token = jwtService.generateToken(userDetails);
        return new AuthResponse(token, toSummary(user));
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
        return toSummary(user);
    }

    private UserSummaryDto toSummary(User user) {
        List<String> roles = user.getRoles().stream()
                .map(r -> r.getName().name())
                .sorted()
                .toList();

        StudentProfile sp = studentProfileRepository.findDetailedByUserId(user.getId()).orElse(null);
        AdminProfile ap = adminProfileRepository.findByUserId(user.getId()).orElse(null);

        return new UserSummaryDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                roles,
                sp != null ? sp.getRollNumber() : null,
                sp != null && sp.getDepartment() != null ? sp.getDepartment().getId() : null,
                sp != null && sp.getDepartment() != null ? sp.getDepartment().getName() : null,
                sp != null && sp.getSemester() != null ? sp.getSemester().getId() : null,
                sp != null && sp.getSemester() != null ? sp.getSemester().getNumber() : null,
                sp != null ? sp.getXpPoints() : null,
                sp != null ? sp.getCurrentLevel() : null,
                ap != null ? ap.getDesignation() : null
        );
    }
}

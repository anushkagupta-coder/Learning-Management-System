package com.collegeconnect.auth;

import com.collegeconnect.auth.AuthService.AuthResponse;
import com.collegeconnect.auth.AuthService.LoginRequest;
import com.collegeconnect.auth.AuthService.RegisterStudentRequest;
import com.collegeconnect.auth.AuthService.UserSummaryDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/student/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registerStudent(@Valid @RequestBody RegisterStudentRequest request) {
        return authService.registerStudent(request);
    }

    @PostMapping("/student/login")
    public AuthResponse loginStudent(@Valid @RequestBody LoginRequest request) {
        return authService.loginWithRequiredRole(request, RoleName.ROLE_STUDENT);
    }

    @PostMapping("/admin/login")
    public AuthResponse loginAdmin(@Valid @RequestBody LoginRequest request) {
        return authService.loginWithRequiredRole(request, RoleName.ROLE_ADMIN);
    }

    @GetMapping("/me")
    public UserSummaryDto me(@AuthenticationPrincipal CustomUserDetails principal) {
        return authService.getCurrentUser(principal.getId());
    }
}

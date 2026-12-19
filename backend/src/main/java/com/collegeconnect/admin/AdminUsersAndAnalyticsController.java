package com.collegeconnect.admin;

import com.collegeconnect.admin.AdminUserAndAnalyticsService.CreateFacultyRequest;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.CreateStudentRequest;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.FacultyRecordDto;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.PlatformAnalyticsDto;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.StudentRecordDto;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.ToggleStatusRequest;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.UpdateFacultyRequest;
import com.collegeconnect.admin.AdminUserAndAnalyticsService.UpdateStudentRequest;
import com.collegeconnect.auth.CustomUserDetails;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUsersAndAnalyticsController {

    private final AdminUserAndAnalyticsService service;

    public AdminUsersAndAnalyticsController(AdminUserAndAnalyticsService service) {
        this.service = service;
    }

    @GetMapping("/analytics")
    public PlatformAnalyticsDto analytics() {
        return service.getPlatformAnalytics();
    }

    @GetMapping("/users/students")
    public List<StudentRecordDto> listStudents(@RequestParam(required = false) String q) {
        return service.listStudents(q);
    }

    @PostMapping("/users/students")
    @ResponseStatus(HttpStatus.CREATED)
    public StudentRecordDto createStudent(
            @Valid @RequestBody CreateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return service.createStudent(request, admin);
    }

    @PutMapping("/users/students/{userId}")
    public StudentRecordDto updateStudent(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return service.updateStudent(userId, request, admin);
    }

    @GetMapping("/users/faculty")
    public List<FacultyRecordDto> listFaculty() {
        return service.listFaculty();
    }

    @PostMapping("/users/faculty")
    @ResponseStatus(HttpStatus.CREATED)
    public FacultyRecordDto createFaculty(
            @Valid @RequestBody CreateFacultyRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return service.createFaculty(request, admin);
    }

    @PutMapping("/users/faculty/{userId}")
    public FacultyRecordDto updateFaculty(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateFacultyRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return service.updateFaculty(userId, request, admin);
    }

    @PatchMapping("/users/{userId}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setStatus(
            @PathVariable Long userId,
            @RequestBody ToggleStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        service.setUserActiveStatus(userId, request.active(), admin);
    }
}

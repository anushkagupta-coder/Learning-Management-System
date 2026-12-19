package com.collegeconnect.admin;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.Semester;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.academics.Subject;
import com.collegeconnect.academics.SubjectRepository;
import com.collegeconnect.auth.AuthService;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.FacultyProfile;
import com.collegeconnect.auth.FacultyProfileRepository;
import com.collegeconnect.auth.Role;
import com.collegeconnect.auth.RoleName;
import com.collegeconnect.auth.RoleRepository;
import com.collegeconnect.auth.StudentProfile;
import com.collegeconnect.auth.StudentProfileRepository;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.community.CommunityPostRepository;
import com.collegeconnect.community.CommunityReportRepository;
import com.collegeconnect.community.ReportStatus;
import com.collegeconnect.events.CampusEventRepository;
import com.collegeconnect.events.EventRegistrationRepository;
import com.collegeconnect.mocktests.AttemptStatus;
import com.collegeconnect.mocktests.MockTestAttemptRepository;
import com.collegeconnect.mocktests.MockTestRepository;
import com.collegeconnect.news.NewsArticleRepository;
import com.collegeconnect.notes.AiNoteJobRepository;
import com.collegeconnect.notes.StudyNoteRepository;
import com.collegeconnect.placements.CareerPathRepository;
import com.collegeconnect.placements.PlacementNewsRepository;
import com.collegeconnect.questionpapers.QuestionPaperRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserAndAnalyticsService {

    public record StudentRecordDto(
            Long userId,
            String fullName,
            String email,
            String rollNumber,
            Long departmentId,
            String departmentName,
            Long semesterId,
            Integer semesterNumber,
            Integer xpPoints,
            Integer currentLevel,
            boolean active,
            Instant createdAt
    ) {}

    public record CreateStudentRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 1, max = 40) String rollNumber,
            Long departmentId,
            Long semesterId
    ) {}

    public record UpdateStudentRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Size(min = 1, max = 40) String rollNumber,
            Long departmentId,
            Long semesterId,
            Boolean active
    ) {}

    public record AssignedSubjectRef(Long id, String code, String name) {}

    public record FacultyRecordDto(
            Long userId,
            String fullName,
            String email,
            String employeeCode,
            String designation,
            Long departmentId,
            String departmentName,
            List<AssignedSubjectRef> assignedSubjects,
            boolean active,
            Instant createdAt
    ) {}

    public record CreateFacultyRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 2, max = 40) String employeeCode,
            @NotBlank @Size(min = 2, max = 100) String designation,
            Long departmentId,
            List<Long> assignedSubjectIds
    ) {}

    public record UpdateFacultyRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Size(min = 2, max = 100) String designation,
            Long departmentId,
            List<Long> assignedSubjectIds,
            Boolean active
    ) {}

    public record ToggleStatusRequest(boolean active) {}

    public record PlatformAnalyticsDto(
            long totalStudents,
            long activeStudents,
            long totalFaculty,
            long totalDepartments,
            long totalSubjects,
            long totalQuestionPapers,
            long totalStudyNotes,
            long totalAiJobs,
            long totalMockTests,
            long totalMockAttempts,
            long totalCommunityPosts,
            long openCommunityReports,
            long totalPlacementNews,
            long totalCareerPaths,
            long totalNewsArticles,
            long totalCampusEvents,
            long totalEventRegistrations
    ) {}

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final FacultyProfileRepository facultyProfileRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    private final QuestionPaperRepository paperRepository;
    private final StudyNoteRepository noteRepository;
    private final AiNoteJobRepository aiJobRepository;
    private final MockTestRepository mockTestRepository;
    private final MockTestAttemptRepository attemptRepository;
    private final CommunityPostRepository postRepository;
    private final CommunityReportRepository reportRepository;
    private final PlacementNewsRepository placementNewsRepository;
    private final CareerPathRepository careerPathRepository;
    private final NewsArticleRepository newsArticleRepository;
    private final CampusEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;

    public AdminUserAndAnalyticsService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            StudentProfileRepository studentProfileRepository,
            FacultyProfileRepository facultyProfileRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            QuestionPaperRepository paperRepository,
            StudyNoteRepository noteRepository,
            AiNoteJobRepository aiJobRepository,
            MockTestRepository mockTestRepository,
            MockTestAttemptRepository attemptRepository,
            CommunityPostRepository postRepository,
            CommunityReportRepository reportRepository,
            PlacementNewsRepository placementNewsRepository,
            CareerPathRepository careerPathRepository,
            NewsArticleRepository newsArticleRepository,
            CampusEventRepository eventRepository,
            EventRegistrationRepository registrationRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.facultyProfileRepository = facultyProfileRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.paperRepository = paperRepository;
        this.noteRepository = noteRepository;
        this.aiJobRepository = aiJobRepository;
        this.mockTestRepository = mockTestRepository;
        this.attemptRepository = attemptRepository;
        this.postRepository = postRepository;
        this.reportRepository = reportRepository;
        this.placementNewsRepository = placementNewsRepository;
        this.careerPathRepository = careerPathRepository;
        this.newsArticleRepository = newsArticleRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
    }

    // --- Student Records ---

    @Transactional(readOnly = true)
    public List<StudentRecordDto> listStudents(String q) {
        String search = q != null && !q.isBlank() ? q.trim().toLowerCase() : null;
        return studentProfileRepository.findAllDetailed().stream()
                .filter(sp -> search == null
                        || sp.getUser().getFullName().toLowerCase().contains(search)
                        || sp.getUser().getEmail().toLowerCase().contains(search)
                        || sp.getRollNumber().toLowerCase().contains(search))
                .map(this::toStudentDto)
                .toList();
    }

    @Transactional
    public StudentRecordDto createStudent(CreateStudentRequest req, CustomUserDetails admin) {
        String email = req.email().trim().toLowerCase();
        String roll = AuthService.normalizeAndValidateRollNumber(req.rollNumber());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered: " + email);
        }
        if (studentProfileRepository.existsByRollNumberIgnoreCase(roll)) {
            throw new ApiException(HttpStatus.CONFLICT, "Roll number already registered: " + roll);
        }
        Role studentRole = roleRepository.findByName(RoleName.ROLE_STUDENT)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Student role missing"));

        User user = new User();
        user.setEmail(email);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.getRoles().add(studentRole);
        user = userRepository.save(user);

        StudentProfile sp = new StudentProfile();
        sp.setUser(user);
        sp.setRollNumber(roll);
        sp.setDepartment(resolveDepartment(req.departmentId()));
        sp.setSemester(resolveSemester(req.semesterId()));
        sp = studentProfileRepository.save(sp);

        auditLogService.record(admin.getId(), admin.getUsername(), "STUDENT_RECORD_CREATED", "StudentProfile",
                String.valueOf(user.getId()), "Created student record: " + roll + " (" + email + ")");
        return toStudentDto(sp);
    }

    @Transactional
    public StudentRecordDto updateStudent(Long userId, UpdateStudentRequest req, CustomUserDetails admin) {
        StudentProfile sp = studentProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student record not found"));
        String roll = AuthService.normalizeAndValidateRollNumber(req.rollNumber());
        studentProfileRepository.findByRollNumberIgnoreCase(roll)
                .filter(other -> !other.getUser().getId().equals(userId))
                .ifPresent(other -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Roll number already exists: " + roll);
                });

        User user = sp.getUser();
        user.setFullName(req.fullName().trim());
        if (req.active() != null) {
            user.setActive(req.active());
        }
        userRepository.save(user);

        sp.setRollNumber(roll);
        sp.setDepartment(resolveDepartment(req.departmentId()));
        sp.setSemester(resolveSemester(req.semesterId()));
        sp = studentProfileRepository.save(sp);

        auditLogService.record(admin.getId(), admin.getUsername(), "STUDENT_RECORD_UPDATED", "StudentProfile",
                String.valueOf(userId), "Updated student record: " + roll);
        return toStudentDto(sp);
    }

    // --- Faculty Accounts ---

    @Transactional(readOnly = true)
    public List<FacultyRecordDto> listFaculty() {
        return facultyProfileRepository.findAllDetailed().stream()
                .map(this::toFacultyDto)
                .toList();
    }

    @Transactional
    public FacultyRecordDto createFaculty(CreateFacultyRequest req, CustomUserDetails admin) {
        String email = req.email().trim().toLowerCase();
        String empCode = req.employeeCode().trim().toUpperCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered: " + email);
        }
        if (facultyProfileRepository.existsByEmployeeCodeIgnoreCase(empCode)) {
            throw new ApiException(HttpStatus.CONFLICT, "Employee code already exists: " + empCode);
        }

        Role facultyRole = roleRepository.findByName(RoleName.ROLE_FACULTY)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Faculty role missing"));

        User user = new User();
        user.setEmail(email);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.getRoles().add(facultyRole);
        user = userRepository.save(user);

        FacultyProfile fp = new FacultyProfile();
        fp.setUser(user);
        fp.setEmployeeCode(empCode);
        fp.setDesignation(req.designation().trim());
        fp.setDepartment(resolveDepartment(req.departmentId()));
        fp.getAssignedSubjects().addAll(resolveSubjects(req.assignedSubjectIds()));
        fp = facultyProfileRepository.save(fp);

        auditLogService.record(admin.getId(), admin.getUsername(), "FACULTY_ACCOUNT_CREATED", "FacultyProfile",
                String.valueOf(user.getId()), "Created faculty account: " + empCode + " (" + email + ")");
        return toFacultyDto(fp);
    }

    @Transactional
    public FacultyRecordDto updateFaculty(Long userId, UpdateFacultyRequest req, CustomUserDetails admin) {
        FacultyProfile fp = facultyProfileRepository.findDetailedByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty account not found"));

        User user = fp.getUser();
        user.setFullName(req.fullName().trim());
        if (req.active() != null) {
            user.setActive(req.active());
        }
        userRepository.save(user);

        fp.setDesignation(req.designation().trim());
        fp.setDepartment(resolveDepartment(req.departmentId()));
        fp.getAssignedSubjects().clear();
        fp.getAssignedSubjects().addAll(resolveSubjects(req.assignedSubjectIds()));
        fp = facultyProfileRepository.save(fp);

        auditLogService.record(admin.getId(), admin.getUsername(), "FACULTY_ACCOUNT_UPDATED", "FacultyProfile",
                String.valueOf(userId), "Updated faculty account: " + fp.getEmployeeCode());
        return toFacultyDto(fp);
    }

    @Transactional
    public void setUserActiveStatus(Long userId, boolean active, CustomUserDetails admin) {
        if (userId.equals(admin.getId()) && !active) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own admin account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        user.setActive(active);
        userRepository.save(user);

        auditLogService.record(admin.getId(), admin.getUsername(),
                active ? "USER_ACCOUNT_ACTIVATED" : "USER_ACCOUNT_DEACTIVATED",
                "User", String.valueOf(userId), "Set active=" + active + " for " + user.getEmail());
    }

    // --- Platform Analytics ---

    @Transactional(readOnly = true)
    public PlatformAnalyticsDto getPlatformAnalytics() {
        List<StudentProfile> students = studentProfileRepository.findAllDetailed();
        long activeStudents = students.stream().filter(s -> s.getUser().isActive()).count();
        long submittedAttempts = attemptRepository.findAll().stream()
                .filter(a -> a.getStatus() == AttemptStatus.SUBMITTED).count();
        long openReports = reportRepository.findDetailedByStatus(ReportStatus.OPEN).size();

        return new PlatformAnalyticsDto(
                students.size(),
                activeStudents,
                facultyProfileRepository.count(),
                departmentRepository.count(),
                subjectRepository.count(),
                paperRepository.count(),
                noteRepository.count(),
                aiJobRepository.count(),
                mockTestRepository.count(),
                submittedAttempts,
                postRepository.count(),
                openReports,
                placementNewsRepository.count(),
                careerPathRepository.count(),
                newsArticleRepository.count(),
                eventRepository.count(),
                registrationRepository.count()
        );
    }

    private Department resolveDepartment(Long id) {
        if (id == null) return null;
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
    }

    private Semester resolveSemester(Long id) {
        if (id == null) return null;
        return semesterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found"));
    }

    private Set<Subject> resolveSubjects(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return Set.of();
        return new HashSet<>(subjectRepository.findAllById(ids));
    }

    private StudentRecordDto toStudentDto(StudentProfile sp) {
        User u = sp.getUser();
        return new StudentRecordDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                sp.getRollNumber(),
                sp.getDepartment() != null ? sp.getDepartment().getId() : null,
                sp.getDepartment() != null ? sp.getDepartment().getName() : null,
                sp.getSemester() != null ? sp.getSemester().getId() : null,
                sp.getSemester() != null ? sp.getSemester().getNumber() : null,
                sp.getXpPoints(),
                sp.getCurrentLevel(),
                u.isActive(),
                u.getCreatedAt()
        );
    }

    private FacultyRecordDto toFacultyDto(FacultyProfile fp) {
        User u = fp.getUser();
        List<AssignedSubjectRef> subs = fp.getAssignedSubjects().stream()
                .map(s -> new AssignedSubjectRef(s.getId(), s.getCode(), s.getName()))
                .toList();
        return new FacultyRecordDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                fp.getEmployeeCode(),
                fp.getDesignation(),
                fp.getDepartment() != null ? fp.getDepartment().getId() : null,
                fp.getDepartment() != null ? fp.getDepartment().getName() : null,
                subs,
                u.isActive(),
                u.getCreatedAt()
        );
    }
}

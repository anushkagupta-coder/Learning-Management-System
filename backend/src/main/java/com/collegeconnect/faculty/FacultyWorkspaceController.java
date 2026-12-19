package com.collegeconnect.faculty;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.FacultyProfile;
import com.collegeconnect.auth.FacultyProfileRepository;
import com.collegeconnect.calendar.CalendarEventType;
import com.collegeconnect.calendar.CalendarService;
import com.collegeconnect.calendar.CalendarService.CalendarEventDto;
import com.collegeconnect.calendar.CalendarService.CalendarEventRequest;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.mocktests.MockTestService;
import com.collegeconnect.mocktests.MockTestService.AdminMockTestDetailDto;
import com.collegeconnect.mocktests.MockTestService.MockTestRequest;
import com.collegeconnect.mocktests.MockTestService.MockTestSummaryDto;
import com.collegeconnect.mocktests.MockTestService.QuestionRequest;
import com.collegeconnect.news.NewsCategory;
import com.collegeconnect.news.NewsService;
import com.collegeconnect.news.NewsService.NewsArticleDto;
import com.collegeconnect.news.NewsService.NewsRequest;
import com.collegeconnect.notes.StudyNoteService;
import com.collegeconnect.notes.StudyNoteService.NoteMetadataRequest;
import com.collegeconnect.notes.StudyNoteService.StudyNoteDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/faculty")
@PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
public class FacultyWorkspaceController {

    public record AssignedSubjectDto(Long id, String code, String name) {}

    public record FacultyContextDto(
            String fullName,
            String employeeCode,
            String designation,
            Long departmentId,
            String departmentName,
            List<AssignedSubjectDto> assignedSubjects
    ) {}

    public record AssignmentDeadlineRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @Size(max = 1000) String description,
            @NotNull LocalDate dueDate,
            Long departmentId,
            Long semesterId
    ) {}

    private static final Set<NewsCategory> ALLOWED_FACULTY_NEWS = Set.of(
            NewsCategory.ACADEMIC_UPDATE,
            NewsCategory.EXAM_NOTICE,
            NewsCategory.COLLEGE_ANNOUNCEMENT,
            NewsCategory.WORKSHOP
    );

    private final FacultyProfileRepository facultyProfileRepository;
    private final StudyNoteService noteService;
    private final NewsService newsService;
    private final CalendarService calendarService;
    private final MockTestService mockTestService;

    public FacultyWorkspaceController(
            FacultyProfileRepository facultyProfileRepository,
            StudyNoteService noteService,
            NewsService newsService,
            CalendarService calendarService,
            MockTestService mockTestService) {
        this.facultyProfileRepository = facultyProfileRepository;
        this.noteService = noteService;
        this.newsService = newsService;
        this.calendarService = calendarService;
        this.mockTestService = mockTestService;
    }

    @GetMapping("/me")
    public FacultyContextDto getMyFacultyContext(@AuthenticationPrincipal CustomUserDetails principal) {
        FacultyProfile fp = facultyProfileRepository.findDetailedByUserId(principal.getId()).orElse(null);
        if (fp == null) {
            return new FacultyContextDto(principal.getFullName(), "ADMIN", "Administrator", null, null, List.of());
        }
        List<AssignedSubjectDto> subs = fp.getAssignedSubjects().stream()
                .map(s -> new AssignedSubjectDto(s.getId(), s.getCode(), s.getName()))
                .toList();
        return new FacultyContextDto(
                fp.getUser().getFullName(),
                fp.getEmployeeCode(),
                fp.getDesignation(),
                fp.getDepartment() != null ? fp.getDepartment().getId() : null,
                fp.getDepartment() != null ? fp.getDepartment().getName() : null,
                subs
        );
    }

    @PostMapping(value = "/notes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public StudyNoteDto uploadNote(
            @Valid @RequestPart("metadata") NoteMetadataRequest metadata,
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails principal) {
        assertSubjectAllowedForFaculty(principal, metadata.subjectId());
        return noteService.createNote(metadata, file, principal);
    }

    @PostMapping(value = "/announcements", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public NewsArticleDto publishAcademicAnnouncement(
            @Valid @RequestPart("metadata") NewsRequest metadata,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @AuthenticationPrincipal CustomUserDetails principal) {
        if (!isAdmin(principal) && !ALLOWED_FACULTY_NEWS.contains(metadata.category())) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Faculty members can only publish Academic Updates, Exam Notices, Workshops, or Announcements.");
        }
        return newsService.create(metadata, image, principal);
    }

    @PostMapping("/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public CalendarEventDto publishAssignmentDeadline(
            @Valid @RequestBody AssignmentDeadlineRequest req,
            @AuthenticationPrincipal CustomUserDetails principal) {
        CalendarEventRequest calReq = new CalendarEventRequest(
                req.title(),
                req.description(),
                CalendarEventType.ASSIGNMENT_DEADLINE,
                req.dueDate(),
                null,
                null,
                "Submission Portal",
                req.departmentId(),
                req.semesterId()
        );
        return calendarService.createEvent(calReq, principal);
    }

    @PostMapping("/mock-tests")
    @ResponseStatus(HttpStatus.CREATED)
    public MockTestSummaryDto createQuiz(
            @Valid @RequestBody MockTestRequest request,
            @AuthenticationPrincipal CustomUserDetails principal) {
        assertSubjectAllowedForFaculty(principal, request.subjectId());
        return mockTestService.createTest(request, principal);
    }

    @PostMapping("/mock-tests/{testId}/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminMockTestDetailDto addQuizQuestion(
            @PathVariable Long testId,
            @Valid @RequestBody QuestionRequest request,
            @AuthenticationPrincipal CustomUserDetails principal) {
        return mockTestService.addQuestion(testId, request, principal);
    }

    private void assertSubjectAllowedForFaculty(CustomUserDetails principal, Long subjectId) {
        if (isAdmin(principal)) {
            return;
        }
        FacultyProfile fp = facultyProfileRepository.findDetailedByUserId(principal.getId()).orElse(null);
        if (fp != null && !fp.getAssignedSubjects().isEmpty()) {
            Set<Long> assignedIds = fp.getAssignedSubjects().stream()
                    .map(s -> s.getId())
                    .collect(Collectors.toSet());
            if (subjectId == null || !assignedIds.contains(subjectId)) {
                throw new ApiException(HttpStatus.FORBIDDEN,
                        "Faculty permission restricted to your assigned subjects.");
            }
        }
    }

    private boolean isAdmin(CustomUserDetails user) {
        return user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}

package com.collegeconnect.mocktests;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.Semester;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.academics.Subject;
import com.collegeconnect.academics.SubjectRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.gamification.GamificationService;
import com.collegeconnect.gamification.LearningActivityType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MockTestService {

    public record StudentQuestionDto(
            Long id,
            Integer questionOrder,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            Integer marks
    ) {}

    public record AdminQuestionDto(
            Long id,
            Integer questionOrder,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String correctOption,
            Integer marks,
            String explanation
    ) {}

    public record MockTestSummaryDto(
            Long id,
            String title,
            String description,
            MockTestCategory category,
            Long departmentId,
            String departmentName,
            Long semesterId,
            String semesterLabel,
            Long subjectId,
            String subjectCode,
            String subjectName,
            Integer durationMinutes,
            Integer passingPercentage,
            Instant scheduledStart,
            Instant scheduledEnd,
            boolean published,
            int questionCount,
            int totalMarks,
            Instant createdAt
    ) {}

    public record AdminMockTestDetailDto(
            MockTestSummaryDto test,
            List<AdminQuestionDto> questions,
            long submittedAttemptsCount,
            double averagePercentage,
            double passRatePercentage
    ) {}

    public record StartAttemptDto(
            Long attemptId,
            MockTestSummaryDto test,
            Instant startedAt,
            List<StudentQuestionDto> questions
    ) {}

    public record QuestionReviewDto(
            Long questionId,
            Integer questionOrder,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String selectedOption,
            String correctOption,
            boolean correct,
            Integer marks,
            String explanation
    ) {}

    public record AttemptResultDto(
            Long attemptId,
            Long mockTestId,
            String testTitle,
            MockTestCategory category,
            AttemptStatus status,
            int score,
            int totalMarks,
            int percentage,
            boolean passed,
            int timeSpentSeconds,
            Instant startedAt,
            Instant submittedAt,
            List<QuestionReviewDto> review
    ) {}

    public record MockTestRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @Size(max = 800) String description,
            @NotNull MockTestCategory category,
            Long departmentId,
            Long semesterId,
            Long subjectId,
            @NotNull @Min(1) @Max(240) Integer durationMinutes,
            @NotNull @Min(1) @Max(100) Integer passingPercentage,
            Instant scheduledStart,
            Instant scheduledEnd,
            Boolean published
    ) {}

    public record QuestionRequest(
            @NotBlank @Size(min = 4, max = 1500) String questionText,
            @NotBlank @Size(max = 400) String optionA,
            @NotBlank @Size(max = 400) String optionB,
            @NotBlank @Size(max = 400) String optionC,
            @NotBlank @Size(max = 400) String optionD,
            @NotBlank @Pattern(regexp = "^[A-Da-d]$", message = "correctOption must be A, B, C, or D") String correctOption,
            @Min(1) @Max(50) Integer marks,
            @Size(max = 800) String explanation,
            @Min(1) Integer questionOrder
    ) {}

    public record SubmitAttemptRequest(
            @NotNull Map<Long, String> answers,
            @Min(0) Integer timeSpentSeconds
    ) {}

    private final MockTestRepository testRepository;
    private final MockTestQuestionRepository questionRepository;
    private final MockTestAttemptRepository attemptRepository;
    private final MockTestAnswerRepository answerRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final GamificationService gamificationService;

    public MockTestService(
            MockTestRepository testRepository,
            MockTestQuestionRepository questionRepository,
            MockTestAttemptRepository attemptRepository,
            MockTestAnswerRepository answerRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            GamificationService gamificationService) {
        this.testRepository = testRepository;
        this.questionRepository = questionRepository;
        this.attemptRepository = attemptRepository;
        this.answerRepository = answerRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.gamificationService = gamificationService;
    }

    // --- Student Endpoints ---

    @Transactional(readOnly = true)
    public List<MockTestSummaryDto> listPublishedTests(
            MockTestCategory category,
            Long departmentId,
            Long subjectId,
            String q) {
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        return testRepository.searchTests(true, category, departmentId, subjectId, searchPattern).stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional
    public StartAttemptDto startAttempt(Long userId, Long testId) {
        MockTest test = testRepository.findById(testId)
                .filter(MockTest::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Mock test not found"));

        if (test.getQuestions().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This mock test does not have any questions yet.");
        }

        Instant now = Instant.now();
        if (test.getScheduledStart() != null && now.isBefore(test.getScheduledStart())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This mock test has not started yet.");
        }
        if (test.getScheduledEnd() != null && now.isAfter(test.getScheduledEnd())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The scheduled window for this mock test has ended.");
        }

        MockTestAttempt attempt = attemptRepository
                .findFirstByStudentIdAndMockTestIdAndStatusOrderByStartedAtDesc(
                        userId, testId, AttemptStatus.IN_PROGRESS)
                .orElseGet(() -> {
                    User student = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                    MockTestAttempt a = new MockTestAttempt();
                    a.setMockTest(test);
                    a.setStudent(student);
                    a.setStatus(AttemptStatus.IN_PROGRESS);
                    return attemptRepository.save(a);
                });

        List<StudentQuestionDto> questions = test.getQuestions().stream()
                .sorted(Comparator.comparingInt(MockTestQuestion::getQuestionOrder).thenComparingLong(MockTestQuestion::getId))
                .map(q -> new StudentQuestionDto(
                        q.getId(), q.getQuestionOrder(), q.getQuestionText(),
                        q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD(), q.getMarks()))
                .toList();

        return new StartAttemptDto(attempt.getId(), toSummaryDto(test), attempt.getStartedAt(), questions);
    }

    @Transactional
    public AttemptResultDto submitAttempt(Long userId, Long attemptId, SubmitAttemptRequest req) {
        MockTestAttempt attempt = attemptRepository.findById(attemptId)
                .filter(a -> a.getStudent().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Mock test attempt not found"));

        if (attempt.getStatus() == AttemptStatus.SUBMITTED) {
            return toResultDto(attempt);
        }

        MockTest test = attempt.getMockTest();
        List<MockTestQuestion> questions = questionRepository.findByMockTestIdOrderByQuestionOrderAscIdAsc(test.getId());
        Map<Long, String> submitted = req.answers() != null ? req.answers() : Map.of();

        attempt.getAnswers().clear();
        int score = 0;
        int totalMarks = 0;

        for (MockTestQuestion q : questions) {
            int qMarks = q.getMarks() != null ? q.getMarks() : 1;
            totalMarks += qMarks;
            String rawChoice = submitted.get(q.getId());
            String choice = rawChoice != null && !rawChoice.isBlank() ? rawChoice.trim().toUpperCase() : null;
            boolean isCorrect = choice != null && choice.equalsIgnoreCase(q.getCorrectOption());
            if (isCorrect) {
                score += qMarks;
            }

            MockTestAnswer ans = new MockTestAnswer();
            ans.setAttempt(attempt);
            ans.setQuestion(q);
            ans.setSelectedOption(choice);
            ans.setCorrect(isCorrect);
            attempt.getAnswers().add(ans);
        }

        int pct = totalMarks == 0 ? 0 : (int) Math.round((score * 100.0) / totalMarks);
        boolean passed = pct >= test.getPassingPercentage();

        attempt.setScore(score);
        attempt.setTotalMarks(totalMarks);
        attempt.setPercentage(pct);
        attempt.setPassed(passed);
        attempt.setTimeSpentSeconds(req.timeSpentSeconds() != null ? req.timeSpentSeconds() : 0);
        attempt.setStatus(AttemptStatus.SUBMITTED);
        attempt.setSubmittedAt(Instant.now());
        attempt = attemptRepository.save(attempt);

        gamificationService.recordSystemActivityIfStudent(
                userId,
                LearningActivityType.QUIZ_COMPLETED,
                "Mock Test: " + test.getTitle() + " (" + pct + "%)",
                "MOCK_ATTEMPT_" + attempt.getId());

        return toResultDto(attempt);
    }

    @Transactional(readOnly = true)
    public List<AttemptResultDto> listMyAttempts(Long userId) {
        return attemptRepository.findByStudentIdWithTest(userId).stream()
                .filter(a -> a.getStatus() == AttemptStatus.SUBMITTED)
                .map(this::toSummaryResultDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AttemptResultDto getMyAttemptDetail(Long userId, Long attemptId) {
        MockTestAttempt attempt = attemptRepository.findById(attemptId)
                .filter(a -> a.getStudent().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Mock test attempt not found"));
        return toResultDto(attempt);
    }

    // --- Admin Endpoints ---

    @Transactional(readOnly = true)
    public List<MockTestSummaryDto> listAllForAdmin() {
        return testRepository.searchTests(false, null, null, null, null).stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminMockTestDetailDto getAdminDetail(Long testId) {
        MockTest test = testRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("Mock test not found"));
        List<AdminQuestionDto> questions = test.getQuestions().stream()
                .sorted(Comparator.comparingInt(MockTestQuestion::getQuestionOrder).thenComparingLong(MockTestQuestion::getId))
                .map(this::toAdminQuestionDto)
                .toList();

        List<MockTestAttempt> submitted = attemptRepository.findByMockTestIdAndStatus(testId, AttemptStatus.SUBMITTED);
        long count = submitted.size();
        double avgPct = count == 0 ? 0.0 : submitted.stream().mapToInt(MockTestAttempt::getPercentage).average().orElse(0.0);
        double passRate = count == 0 ? 0.0
                : (submitted.stream().filter(MockTestAttempt::isPassed).count() * 100.0) / count;

        return new AdminMockTestDetailDto(toSummaryDto(test), questions, count,
                Math.round(avgPct * 10.0) / 10.0, Math.round(passRate * 10.0) / 10.0);
    }

    @Transactional
    public MockTestSummaryDto createTest(MockTestRequest req, CustomUserDetails admin) {
        MockTest test = new MockTest();
        applyTest(test, req, admin.getId());
        test = testRepository.save(test);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_CREATED", "MockTest",
                String.valueOf(test.getId()), "Created mock test: " + test.getTitle());
        return toSummaryDto(test);
    }

    @Transactional
    public MockTestSummaryDto updateTest(Long testId, MockTestRequest req, CustomUserDetails admin) {
        MockTest test = testRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("Mock test not found"));
        applyTest(test, req, null);
        test = testRepository.save(test);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_UPDATED", "MockTest",
                String.valueOf(test.getId()), "Updated mock test: " + test.getTitle());
        return toSummaryDto(test);
    }

    @Transactional
    public void deleteTest(Long testId, CustomUserDetails admin) {
        MockTest test = testRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("Mock test not found"));
        String title = test.getTitle();
        List<MockTestAttempt> attempts = attemptRepository.findByMockTestId(testId);
        attemptRepository.deleteAll(attempts);
        testRepository.delete(test);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_DELETED", "MockTest",
                String.valueOf(testId), "Deleted mock test: " + title);
    }

    @Transactional
    public AdminMockTestDetailDto addQuestion(Long testId, QuestionRequest req, CustomUserDetails admin) {
        MockTest test = testRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("Mock test not found"));
        int nextOrder = test.getQuestions().stream()
                .mapToInt(MockTestQuestion::getQuestionOrder)
                .max().orElse(0) + 1;

        MockTestQuestion q = new MockTestQuestion();
        q.setMockTest(test);
        applyQuestion(q, req, nextOrder);
        test.getQuestions().add(q);
        testRepository.save(test);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_QUESTION_ADDED", "MockTest",
                String.valueOf(testId), "Added question to " + test.getTitle());
        return getAdminDetail(testId);
    }

    @Transactional
    public AdminMockTestDetailDto updateQuestion(Long questionId, QuestionRequest req, CustomUserDetails admin) {
        MockTestQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        applyQuestion(q, req, q.getQuestionOrder());
        questionRepository.save(q);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_QUESTION_UPDATED", "MockTestQuestion",
                String.valueOf(questionId), "Updated question #" + questionId);
        return getAdminDetail(q.getMockTest().getId());
    }

    @Transactional
    public AdminMockTestDetailDto deleteQuestion(Long questionId, CustomUserDetails admin) {
        MockTestQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        Long testId = q.getMockTest().getId();
        answerRepository.deleteByQuestionId(questionId);
        q.getMockTest().getQuestions().remove(q);
        questionRepository.delete(q);

        auditLogService.record(admin.getId(), admin.getUsername(), "MOCK_TEST_QUESTION_DELETED", "MockTestQuestion",
                String.valueOf(questionId), "Deleted question #" + questionId);
        return getAdminDetail(testId);
    }

    // --- Helpers ---

    private void applyTest(MockTest test, MockTestRequest req, Long creatorId) {
        if (req.scheduledStart() != null && req.scheduledEnd() != null
                && !req.scheduledEnd().isAfter(req.scheduledStart())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Scheduled end time must be after start time");
        }
        test.setTitle(req.title().trim());
        test.setDescription(req.description() != null && !req.description().isBlank() ? req.description().trim() : null);
        test.setCategory(req.category());
        test.setDurationMinutes(req.durationMinutes());
        test.setPassingPercentage(req.passingPercentage());
        test.setScheduledStart(req.scheduledStart());
        test.setScheduledEnd(req.scheduledEnd());
        test.setPublished(req.published() == null || req.published());

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            test.setDepartment(dept);
        } else {
            test.setDepartment(null);
        }

        if (req.semesterId() != null) {
            Semester sem = semesterRepository.findById(req.semesterId())
                    .orElseThrow(() -> new ResourceNotFoundException("Semester not found"));
            test.setSemester(sem);
        } else {
            test.setSemester(null);
        }

        if (req.subjectId() != null) {
            Subject sub = subjectRepository.findById(req.subjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
            test.setSubject(sub);
        } else {
            test.setSubject(null);
        }

        if (creatorId != null) {
            test.setCreatedBy(userRepository.getReferenceById(creatorId));
        }
    }

    private void applyQuestion(MockTestQuestion q, QuestionRequest req, int defaultOrder) {
        q.setQuestionText(req.questionText().trim());
        q.setOptionA(req.optionA().trim());
        q.setOptionB(req.optionB().trim());
        q.setOptionC(req.optionC().trim());
        q.setOptionD(req.optionD().trim());
        q.setCorrectOption(req.correctOption().trim().toUpperCase());
        q.setMarks(req.marks() != null ? req.marks() : 1);
        q.setExplanation(req.explanation() != null && !req.explanation().isBlank() ? req.explanation().trim() : null);
        q.setQuestionOrder(req.questionOrder() != null ? req.questionOrder() : defaultOrder);
    }

    private MockTestSummaryDto toSummaryDto(MockTest t) {
        int qCount = t.getQuestions().size();
        int totalMarks = t.getQuestions().stream().mapToInt(q -> q.getMarks() != null ? q.getMarks() : 1).sum();
        return new MockTestSummaryDto(
                t.getId(),
                t.getTitle(),
                t.getDescription(),
                t.getCategory(),
                t.getDepartment() != null ? t.getDepartment().getId() : null,
                t.getDepartment() != null ? t.getDepartment().getName() : null,
                t.getSemester() != null ? t.getSemester().getId() : null,
                t.getSemester() != null ? t.getSemester().getLabel() : null,
                t.getSubject() != null ? t.getSubject().getId() : null,
                t.getSubject() != null ? t.getSubject().getCode() : null,
                t.getSubject() != null ? t.getSubject().getName() : null,
                t.getDurationMinutes(),
                t.getPassingPercentage(),
                t.getScheduledStart(),
                t.getScheduledEnd(),
                t.isPublished(),
                qCount,
                totalMarks,
                t.getCreatedAt()
        );
    }

    private AdminQuestionDto toAdminQuestionDto(MockTestQuestion q) {
        return new AdminQuestionDto(
                q.getId(), q.getQuestionOrder(), q.getQuestionText(),
                q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD(),
                q.getCorrectOption(), q.getMarks(), q.getExplanation());
    }

    private AttemptResultDto toSummaryResultDto(MockTestAttempt a) {
        return new AttemptResultDto(
                a.getId(), a.getMockTest().getId(), a.getMockTest().getTitle(), a.getMockTest().getCategory(),
                a.getStatus(), a.getScore(), a.getTotalMarks(), a.getPercentage(), a.isPassed(),
                a.getTimeSpentSeconds(), a.getStartedAt(), a.getSubmittedAt(), List.of());
    }

    private AttemptResultDto toResultDto(MockTestAttempt a) {
        Map<Long, MockTestAnswer> answerMap = a.getAnswers().stream()
                .collect(Collectors.toMap(ans -> ans.getQuestion().getId(), ans -> ans));
        List<QuestionReviewDto> review = a.getMockTest().getQuestions().stream()
                .sorted(Comparator.comparingInt(MockTestQuestion::getQuestionOrder).thenComparingLong(MockTestQuestion::getId))
                .map(q -> {
                    MockTestAnswer ans = answerMap.get(q.getId());
                    return new QuestionReviewDto(
                            q.getId(), q.getQuestionOrder(), q.getQuestionText(),
                            q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD(),
                            ans != null ? ans.getSelectedOption() : null,
                            q.getCorrectOption(),
                            ans != null && ans.isCorrect(),
                            q.getMarks(),
                            q.getExplanation());
                })
                .toList();

        return new AttemptResultDto(
                a.getId(), a.getMockTest().getId(), a.getMockTest().getTitle(), a.getMockTest().getCategory(),
                a.getStatus(), a.getScore(), a.getTotalMarks(), a.getPercentage(), a.isPassed(),
                a.getTimeSpentSeconds(), a.getStartedAt(), a.getSubmittedAt(), review);
    }
}

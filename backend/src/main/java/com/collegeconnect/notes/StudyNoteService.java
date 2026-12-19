package com.collegeconnect.notes;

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
import com.collegeconnect.common.storage.StorageService;
import com.collegeconnect.common.storage.StorageService.StoredFile;
import com.collegeconnect.gamification.GamificationService;
import com.collegeconnect.gamification.LearningActivityType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class StudyNoteService {

    public record StudyNoteDto(
            Long id,
            String title,
            String topicName,
            String facultyName,
            String description,
            String tags,
            Long departmentId,
            String departmentCode,
            String departmentName,
            Long semesterId,
            Integer semesterNumber,
            String semesterLabel,
            Long subjectId,
            String subjectCode,
            String subjectName,
            String originalFilename,
            Long fileSizeBytes,
            Long downloadCount,
            boolean bookmarked,
            String bookmarkFolder,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record NoteMetadataRequest(
            @NotBlank @Size(min = 3, max = 200) String title,
            @NotBlank @Size(min = 2, max = 160) String topicName,
            @Size(max = 120) String facultyName,
            @Size(max = 1200) String description,
            @Size(max = 300) String tags,
            @NotNull Long departmentId,
            @NotNull Long semesterId,
            @NotNull Long subjectId
    ) {}

    public record BookmarkFolderRequest(
            @Size(min = 1, max = 80) String folderName
    ) {}

    public record CreateAiJobRequest(
            @NotNull AiJobType jobType,
            @Size(max = 800) String promptOrQuestion,
            @Size(max = 20) String difficulty
    ) {}

    public record AiJobDto(
            Long id,
            Long noteId,
            AiJobType jobType,
            AiJobStatus status,
            String promptOrQuestion,
            String difficulty,
            String resultJson,
            String errorMessage,
            Instant createdAt,
            Instant completedAt
    ) {}

    public record PdfPayload(Resource resource, String filename, long sizeBytes) {}

    private final StudyNoteRepository noteRepository;
    private final NoteBookmarkRepository bookmarkRepository;
    private final AiNoteJobRepository jobRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final AuditLogService auditLogService;
    private final AiNoteJobRunner aiNoteJobRunner;
    private final GamificationService gamificationService;

    public StudyNoteService(
            StudyNoteRepository noteRepository,
            NoteBookmarkRepository bookmarkRepository,
            AiNoteJobRepository jobRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository,
            StorageService storageService,
            AuditLogService auditLogService,
            AiNoteJobRunner aiNoteJobRunner,
            GamificationService gamificationService) {
        this.noteRepository = noteRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.jobRepository = jobRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.auditLogService = auditLogService;
        this.aiNoteJobRunner = aiNoteJobRunner;
        this.gamificationService = gamificationService;
    }

    @Transactional(readOnly = true)
    public List<StudyNoteDto> listNotes(
            Long userId,
            Long departmentId,
            Long semesterId,
            Long subjectId,
            String q,
            boolean bookmarkedOnly,
            String folderName) {

        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        Map<Long, NoteBookmark> bookmarksByNote = bookmarkRepository.findByStudentId(userId).stream()
                .collect(Collectors.toMap(b -> b.getNote().getId(), b -> b));

        return noteRepository.searchNotes(departmentId, semesterId, subjectId, searchPattern).stream()
                .filter(n -> {
                    NoteBookmark bm = bookmarksByNote.get(n.getId());
                    if (bookmarkedOnly && bm == null) return false;
                    if (folderName != null && !folderName.isBlank()) {
                        return bm != null && bm.getFolderName().equalsIgnoreCase(folderName.trim());
                    }
                    return true;
                })
                .map(n -> {
                    NoteBookmark bm = bookmarksByNote.get(n.getId());
                    return toDto(n, bm != null, bm != null ? bm.getFolderName() : null);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> listBookmarkFolders(Long userId) {
        return bookmarkRepository.findByStudentId(userId).stream()
                .map(NoteBookmark::getFolderName)
                .distinct()
                .sorted()
                .toList();
    }

    @Transactional
    public PdfPayload loadNotePdf(Long noteId, boolean incrementDownload, Long userId) {
        StudyNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new ResourceNotFoundException("Study note not found"));
        Resource resource = storageService.loadAsResource(note.getStorageKey());
        if (incrementDownload) {
            note.setDownloadCount(note.getDownloadCount() + 1);
            noteRepository.save(note);
        }
        if (userId != null) {
            gamificationService.recordSystemActivityIfStudent(
                    userId,
                    LearningActivityType.TOPIC_REVISION,
                    "Notes: " + note.getTitle(),
                    "NOTE_READ_" + note.getId());
        }
        return new PdfPayload(resource, note.getOriginalFilename(), note.getFileSizeBytes());
    }

    @Transactional
    public StudyNoteDto saveBookmark(Long userId, Long noteId, String folderName) {
        StudyNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new ResourceNotFoundException("Study note not found"));
        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String folder = (folderName != null && !folderName.isBlank()) ? folderName.trim() : "Saved Notes";

        NoteBookmark bm = bookmarkRepository.findByStudentIdAndNoteId(userId, noteId)
                .orElseGet(() -> {
                    NoteBookmark nb = new NoteBookmark();
                    nb.setStudent(student);
                    nb.setNote(note);
                    return nb;
                });
        bm.setFolderName(folder);
        bookmarkRepository.save(bm);
        return toDto(note, true, folder);
    }

    @Transactional
    public void removeBookmark(Long userId, Long noteId) {
        bookmarkRepository.deleteByStudentIdAndNoteId(userId, noteId);
    }

    // --- Admin CRUD ---

    @Transactional
    public StudyNoteDto createNote(NoteMetadataRequest req, MultipartFile file, CustomUserDetails admin) {
        StoredFile stored = storageService.storePdf(file, "notes");
        StudyNote note = new StudyNote();
        applyMetadata(note, req);
        note.setStorageKey(stored.storageKey());
        note.setOriginalFilename(stored.originalFilename());
        note.setFileSizeBytes(stored.sizeBytes());
        note.setUploadedBy(userRepository.getReferenceById(admin.getId()));
        note = noteRepository.save(note);

        auditLogService.record(admin.getId(), admin.getUsername(), "STUDY_NOTE_CREATED", "StudyNote",
                String.valueOf(note.getId()), "Uploaded study note: " + note.getTitle());
        return toDto(note, false, null);
    }

    @Transactional
    public StudyNoteDto updateNote(Long noteId, NoteMetadataRequest req, MultipartFile replacementFile, CustomUserDetails admin) {
        StudyNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new ResourceNotFoundException("Study note not found"));
        applyMetadata(note, req);
        if (replacementFile != null && !replacementFile.isEmpty()) {
            String oldKey = note.getStorageKey();
            StoredFile stored = storageService.storePdf(replacementFile, "notes");
            note.setStorageKey(stored.storageKey());
            note.setOriginalFilename(stored.originalFilename());
            note.setFileSizeBytes(stored.sizeBytes());
            storageService.deleteIfExists(oldKey);
        }
        note = noteRepository.save(note);

        auditLogService.record(admin.getId(), admin.getUsername(), "STUDY_NOTE_UPDATED", "StudyNote",
                String.valueOf(note.getId()), "Updated study note: " + note.getTitle());
        return toDto(note, false, null);
    }

    @Transactional
    public void deleteNote(Long noteId, CustomUserDetails admin) {
        StudyNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new ResourceNotFoundException("Study note not found"));
        String title = note.getTitle();
        String key = note.getStorageKey();

        jobRepository.deleteByNoteId(noteId);
        bookmarkRepository.deleteByNoteId(noteId);
        noteRepository.delete(note);
        storageService.deleteIfExists(key);

        auditLogService.record(admin.getId(), admin.getUsername(), "STUDY_NOTE_DELETED", "StudyNote",
                String.valueOf(noteId), "Deleted study note: " + title);
    }

    // --- Asynchronous AI Notes Assistant ---

    @Transactional
    public AiJobDto enqueueAiJob(Long userId, Long noteId, CreateAiJobRequest req) {
        StudyNote note = noteRepository.findById(noteId)
                .orElseThrow(() -> new ResourceNotFoundException("Study note not found"));
        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (req.jobType() == AiJobType.ASK_NOTES
                && (req.promptOrQuestion() == null || req.promptOrQuestion().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a question to ask your notes.");
        }

        AiNoteJob job = new AiNoteJob();
        job.setNote(note);
        job.setStudent(student);
        job.setJobType(req.jobType());
        job.setStatus(AiJobStatus.PENDING);
        job.setPromptOrQuestion(req.promptOrQuestion() != null ? req.promptOrQuestion().trim() : null);
        job.setDifficulty(req.difficulty() != null && !req.difficulty().isBlank()
                ? req.difficulty().trim().toUpperCase()
                : "MEDIUM");
        job = jobRepository.save(job);

        Long jobId = job.getId();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    aiNoteJobRunner.processJobAsync(jobId);
                }
            });
        } else {
            aiNoteJobRunner.processJobAsync(jobId);
        }

        return toJobDto(job);
    }

    @Transactional(readOnly = true)
    public List<AiJobDto> listMyAiJobsForNote(Long userId, Long noteId) {
        return jobRepository.findByNoteIdAndStudentIdOrderByCreatedAtDesc(noteId, userId).stream()
                .map(this::toJobDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AiJobDto getMyAiJob(Long userId, Long jobId) {
        AiNoteJob job = jobRepository.findById(jobId)
                .filter(j -> j.getStudent().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("AI study job not found"));
        return toJobDto(job);
    }

    @Transactional
    public void recordQuizCompletion(Long userId, Long jobId) {
        AiNoteJob job = jobRepository.findById(jobId)
                .filter(j -> j.getStudent().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("AI study job not found"));
        gamificationService.recordSystemActivityIfStudent(
                userId,
                LearningActivityType.QUIZ_COMPLETED,
                "AI Quiz: " + job.getNote().getTitle(),
                "AI_QUIZ_" + job.getId());
    }

    private void applyMetadata(StudyNote note, NoteMetadataRequest req) {
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        Semester sem = semesterRepository.findById(req.semesterId())
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found"));
        Subject sub = subjectRepository.findById(req.subjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        note.setTitle(req.title().trim());
        note.setTopicName(req.topicName().trim());
        note.setFacultyName(trimOrNull(req.facultyName()));
        note.setDescription(trimOrNull(req.description()));
        note.setTags(trimOrNull(req.tags()));
        note.setDepartment(dept);
        note.setSemester(sem);
        note.setSubject(sub);
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private StudyNoteDto toDto(StudyNote n, boolean bookmarked, String folderName) {
        return new StudyNoteDto(
                n.getId(),
                n.getTitle(),
                n.getTopicName(),
                n.getFacultyName(),
                n.getDescription(),
                n.getTags(),
                n.getDepartment().getId(),
                n.getDepartment().getCode(),
                n.getDepartment().getName(),
                n.getSemester().getId(),
                n.getSemester().getNumber(),
                n.getSemester().getLabel(),
                n.getSubject().getId(),
                n.getSubject().getCode(),
                n.getSubject().getName(),
                n.getOriginalFilename(),
                n.getFileSizeBytes(),
                n.getDownloadCount(),
                bookmarked,
                folderName,
                n.getCreatedAt(),
                n.getUpdatedAt()
        );
    }

    private AiJobDto toJobDto(AiNoteJob j) {
        return new AiJobDto(
                j.getId(),
                j.getNote().getId(),
                j.getJobType(),
                j.getStatus(),
                j.getPromptOrQuestion(),
                j.getDifficulty(),
                j.getResultJson(),
                j.getErrorMessage(),
                j.getCreatedAt(),
                j.getCompletedAt()
        );
    }
}

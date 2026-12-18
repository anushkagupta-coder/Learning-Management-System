package com.collegeconnect.questionpapers;

import com.collegeconnect.academics.AcademicYear;
import com.collegeconnect.academics.AcademicYearRepository;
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
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class QuestionPaperService {

    public record PaperCategoryDto(Long id, String code, String name, String description) {}

    public record QuestionPaperDto(
            Long id,
            String title,
            String description,
            Long departmentId,
            String departmentCode,
            String departmentName,
            Long semesterId,
            Integer semesterNumber,
            String semesterLabel,
            Long subjectId,
            String subjectCode,
            String subjectName,
            Long academicYearId,
            String academicYearLabel,
            Long categoryId,
            String categoryCode,
            String categoryName,
            String examSession,
            String originalFilename,
            Long fileSizeBytes,
            Long downloadCount,
            boolean bookmarked,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PaperMetadataRequest(
            @NotBlank @Size(min = 3, max = 200) String title,
            @Size(max = 1000) String description,
            @NotNull Long departmentId,
            @NotNull Long semesterId,
            @NotNull Long subjectId,
            @NotNull Long academicYearId,
            @NotNull Long categoryId,
            @Size(max = 60) String examSession
    ) {}

    public record PdfPayload(Resource resource, String filename, long sizeBytes) {}

    private final QuestionPaperRepository paperRepository;
    private final PaperCategoryRepository categoryRepository;
    private final PaperBookmarkRepository bookmarkRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final AcademicYearRepository academicYearRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final AuditLogService auditLogService;

    public QuestionPaperService(
            QuestionPaperRepository paperRepository,
            PaperCategoryRepository categoryRepository,
            PaperBookmarkRepository bookmarkRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            AcademicYearRepository academicYearRepository,
            UserRepository userRepository,
            StorageService storageService,
            AuditLogService auditLogService) {
        this.paperRepository = paperRepository;
        this.categoryRepository = categoryRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.academicYearRepository = academicYearRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PaperCategoryDto> listCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> new PaperCategoryDto(c.getId(), c.getCode(), c.getName(), c.getDescription()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<QuestionPaperDto> searchPapers(
            Long currentUserId,
            String q,
            Long departmentId,
            Long semesterId,
            Long subjectId,
            Long academicYearId,
            Long categoryId,
            boolean bookmarkedOnly,
            int page,
            int size,
            String sortBy) {

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Sort sort = switch (sortBy != null ? sortBy : "newest") {
            case "downloads" -> Sort.by(Sort.Direction.DESC, "downloadCount", "createdAt");
            case "title" -> Sort.by(Sort.Direction.ASC, "title");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Set<Long> bookmarkedIds = new HashSet<>(bookmarkRepository.findBookmarkedPaperIdsByStudentId(currentUserId));
        if (bookmarkedOnly && bookmarkedIds.isEmpty()) {
            return new PageImpl<>(List.of(), pageable, 0);
        }

        Specification<QuestionPaper> spec = (root, query, cb) -> {
            if (query != null && !Long.class.equals(query.getResultType())) {
                root.fetch("department", JoinType.INNER);
                root.fetch("semester", JoinType.INNER);
                root.fetch("subject", JoinType.INNER);
                root.fetch("academicYear", JoinType.INNER);
                root.fetch("category", JoinType.INNER);
            }

            List<Predicate> predicates = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                        cb.like(cb.lower(root.get("subject").get("name")), pattern),
                        cb.like(cb.lower(root.get("subject").get("code")), pattern)
                ));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            if (semesterId != null) {
                predicates.add(cb.equal(root.get("semester").get("id"), semesterId));
            }
            if (subjectId != null) {
                predicates.add(cb.equal(root.get("subject").get("id"), subjectId));
            }
            if (academicYearId != null) {
                predicates.add(cb.equal(root.get("academicYear").get("id"), academicYearId));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (bookmarkedOnly) {
                predicates.add(root.get("id").in(bookmarkedIds));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<QuestionPaper> result = paperRepository.findAll(spec, pageable);
        return result.map(paper -> toDto(paper, bookmarkedIds.contains(paper.getId())));
    }

    @Transactional(readOnly = true)
    public QuestionPaperDto getPaper(Long id, Long currentUserId) {
        QuestionPaper paper = paperRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        boolean bookmarked = bookmarkRepository.existsByStudentIdAndQuestionPaperId(currentUserId, id);
        return toDto(paper, bookmarked);
    }

    @Transactional(readOnly = true)
    public PdfPayload loadForPreview(Long id) {
        QuestionPaper paper = paperRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        Resource resource = storageService.loadAsResource(paper.getFileStorageKey());
        return new PdfPayload(resource, paper.getOriginalFilename(), paper.getFileSizeBytes());
    }

    @Transactional
    public PdfPayload loadForDownload(Long id) {
        QuestionPaper paper = paperRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        paperRepository.incrementDownloadCount(id);
        Resource resource = storageService.loadAsResource(paper.getFileStorageKey());
        return new PdfPayload(resource, paper.getOriginalFilename(), paper.getFileSizeBytes());
    }

    @Transactional
    public void addBookmark(Long paperId, Long userId) {
        if (bookmarkRepository.existsByStudentIdAndQuestionPaperId(userId, paperId)) {
            return;
        }
        QuestionPaper paper = paperRepository.findById(paperId)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        PaperBookmark bookmark = new PaperBookmark();
        bookmark.setStudent(user);
        bookmark.setQuestionPaper(paper);
        bookmarkRepository.save(bookmark);
    }

    @Transactional
    public void removeBookmark(Long paperId, Long userId) {
        bookmarkRepository.deleteByStudentIdAndQuestionPaperId(userId, paperId);
    }

    @Transactional
    public QuestionPaperDto uploadPaper(
            PaperMetadataRequest req,
            MultipartFile file,
            CustomUserDetails admin) {

        AcademicRefs refs = resolveAndValidateRefs(req);
        User uploader = userRepository.findById(admin.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        String subDir = "papers/" + refs.department().getCode().toLowerCase()
                + "/sem-" + refs.semester().getNumber();
        StoredFile stored = storageService.storePdf(file, subDir);

        QuestionPaper paper = new QuestionPaper();
        applyMetadata(paper, req, refs);
        paper.setFileStorageKey(stored.storageKey());
        paper.setOriginalFilename(stored.originalFilename());
        paper.setFileSizeBytes(stored.sizeBytes());
        paper.setUploadedBy(uploader);
        paper = paperRepository.save(paper);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "PAPER_UPLOADED",
                "QuestionPaper",
                String.valueOf(paper.getId()),
                "Uploaded '" + paper.getTitle() + "' (" + refs.subject().getCode() + ", "
                        + refs.academicYear().getYearLabel() + ")");

        return toDto(paper, false);
    }

    @Transactional
    public QuestionPaperDto updatePaper(
            Long id,
            PaperMetadataRequest req,
            MultipartFile replacementFile,
            CustomUserDetails admin) {

        QuestionPaper paper = paperRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        AcademicRefs refs = resolveAndValidateRefs(req);
        applyMetadata(paper, req, refs);

        if (replacementFile != null && !replacementFile.isEmpty()) {
            String oldKey = paper.getFileStorageKey();
            String subDir = "papers/" + refs.department().getCode().toLowerCase()
                    + "/sem-" + refs.semester().getNumber();
            StoredFile stored = storageService.storePdf(replacementFile, subDir);
            paper.setFileStorageKey(stored.storageKey());
            paper.setOriginalFilename(stored.originalFilename());
            paper.setFileSizeBytes(stored.sizeBytes());
            storageService.deleteIfExists(oldKey);
        }

        paper = paperRepository.save(paper);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "PAPER_UPDATED",
                "QuestionPaper",
                String.valueOf(paper.getId()),
                "Updated '" + paper.getTitle() + "'"
                        + (replacementFile != null && !replacementFile.isEmpty() ? " (replaced PDF)" : ""));

        boolean bookmarked = bookmarkRepository.existsByStudentIdAndQuestionPaperId(admin.getId(), id);
        return toDto(paper, bookmarked);
    }

    @Transactional
    public void deletePaper(Long id, CustomUserDetails admin) {
        QuestionPaper paper = paperRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found"));
        String title = paper.getTitle();
        String storageKey = paper.getFileStorageKey();

        bookmarkRepository.deleteByQuestionPaperId(id);
        paperRepository.delete(paper);
        storageService.deleteIfExists(storageKey);

        auditLogService.record(
                admin.getId(),
                admin.getUsername(),
                "PAPER_DELETED",
                "QuestionPaper",
                String.valueOf(id),
                "Deleted question paper '" + title + "'");
    }

    private record AcademicRefs(
            Department department,
            Semester semester,
            Subject subject,
            AcademicYear academicYear,
            PaperCategory category
    ) {}

    private AcademicRefs resolveAndValidateRefs(PaperMetadataRequest req) {
        Department department = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"));
        Semester semester = semesterRepository.findById(req.semesterId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Semester not found"));
        Subject subject = subjectRepository.findById(req.subjectId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Subject not found"));
        AcademicYear academicYear = academicYearRepository.findById(req.academicYearId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Academic year not found"));
        PaperCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Paper category not found"));

        if (!subject.getDepartment().getId().equals(department.getId())
                || !subject.getSemester().getId().equals(semester.getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Selected subject does not belong to the chosen department and semester");
        }
        return new AcademicRefs(department, semester, subject, academicYear, category);
    }

    private void applyMetadata(QuestionPaper paper, PaperMetadataRequest req, AcademicRefs refs) {
        paper.setTitle(req.title().trim());
        paper.setDescription(req.description() != null ? req.description().trim() : null);
        paper.setDepartment(refs.department());
        paper.setSemester(refs.semester());
        paper.setSubject(refs.subject());
        paper.setAcademicYear(refs.academicYear());
        paper.setCategory(refs.category());
        paper.setExamSession(req.examSession() != null ? req.examSession().trim() : null);
    }

    private QuestionPaperDto toDto(QuestionPaper paper, boolean bookmarked) {
        return new QuestionPaperDto(
                paper.getId(),
                paper.getTitle(),
                paper.getDescription(),
                paper.getDepartment().getId(),
                paper.getDepartment().getCode(),
                paper.getDepartment().getName(),
                paper.getSemester().getId(),
                paper.getSemester().getNumber(),
                paper.getSemester().getLabel(),
                paper.getSubject().getId(),
                paper.getSubject().getCode(),
                paper.getSubject().getName(),
                paper.getAcademicYear().getId(),
                paper.getAcademicYear().getYearLabel(),
                paper.getCategory().getId(),
                paper.getCategory().getCode(),
                paper.getCategory().getName(),
                paper.getExamSession(),
                paper.getOriginalFilename(),
                paper.getFileSizeBytes(),
                paper.getDownloadCount(),
                bookmarked,
                paper.getCreatedAt(),
                paper.getUpdatedAt()
        );
    }
}

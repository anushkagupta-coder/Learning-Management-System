package com.collegeconnect.academics;

import com.collegeconnect.academics.AcademicsService.AcademicYearDto;
import com.collegeconnect.academics.AcademicsService.BranchDto;
import com.collegeconnect.academics.AcademicsService.DepartmentDto;
import com.collegeconnect.academics.AcademicsService.SemesterDto;
import com.collegeconnect.academics.AcademicsService.SubjectDto;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.questionpapers.PaperCategory;
import com.collegeconnect.questionpapers.PaperCategoryRepository;
import com.collegeconnect.questionpapers.QuestionPaperService.PaperCategoryDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/academics")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAcademicsController {

    public record CreateDepartmentReq(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 120) String name,
            @Size(max = 400) String description) {}

    public record CreateBranchReq(
            @NotBlank @Size(max = 25) String code,
            @NotBlank @Size(max = 120) String name,
            @NotNull Long departmentId) {}

    public record CreateSemesterReq(
            @NotNull @Min(1) @Max(12) Integer number,
            @NotBlank @Size(max = 40) String label) {}

    public record CreateSubjectReq(
            @NotBlank @Size(max = 25) String code,
            @NotBlank @Size(max = 140) String name,
            @NotNull Long departmentId,
            @NotNull Long semesterId,
            @Min(1) @Max(12) Integer credits) {}

    public record CreateAcademicYearReq(
            @NotBlank @Size(max = 20) String yearLabel,
            @NotNull @Min(2000) @Max(2100) Integer startYear,
            @NotNull @Min(2000) @Max(2100) Integer endYear) {}

    public record CreatePaperCategoryReq(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 80) String name,
            @Size(max = 255) String description) {}

    private final DepartmentRepository departmentRepository;
    private final BranchRepository branchRepository;
    private final SemesterRepository semesterRepository;
    private final SubjectRepository subjectRepository;
    private final AcademicYearRepository academicYearRepository;
    private final PaperCategoryRepository categoryRepository;
    private final AuditLogService auditLogService;

    public AdminAcademicsController(
            DepartmentRepository departmentRepository,
            BranchRepository branchRepository,
            SemesterRepository semesterRepository,
            SubjectRepository subjectRepository,
            AcademicYearRepository academicYearRepository,
            PaperCategoryRepository categoryRepository,
            AuditLogService auditLogService) {
        this.departmentRepository = departmentRepository;
        this.branchRepository = branchRepository;
        this.semesterRepository = semesterRepository;
        this.subjectRepository = subjectRepository;
        this.academicYearRepository = academicYearRepository;
        this.categoryRepository = categoryRepository;
        this.auditLogService = auditLogService;
    }

    @PostMapping("/departments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public DepartmentDto createDepartment(
            @Valid @RequestBody CreateDepartmentReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        String code = req.code().trim().toUpperCase();
        if (departmentRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Department code already exists: " + code);
        }
        Department dept = new Department();
        dept.setCode(code);
        dept.setName(req.name().trim());
        dept.setDescription(req.description() != null ? req.description().trim() : null);
        dept = departmentRepository.save(dept);
        auditLogService.record(admin.getId(), admin.getUsername(), "DEPARTMENT_CREATED", "Department",
                String.valueOf(dept.getId()), "Created department " + dept.getCode() + " - " + dept.getName());
        return new DepartmentDto(dept.getId(), dept.getCode(), dept.getName(), dept.getDescription());
    }

    @DeleteMapping("/departments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteDepartment(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        try {
            departmentRepository.delete(dept);
            departmentRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete department while subjects or records reference it");
        }
        auditLogService.record(admin.getId(), admin.getUsername(), "DEPARTMENT_DELETED", "Department",
                String.valueOf(id), "Deleted department " + dept.getCode());
    }

    @PostMapping("/branches")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public BranchDto createBranch(
            @Valid @RequestBody CreateBranchReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        String code = req.code().trim().toUpperCase();
        if (branchRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Branch code already exists: " + code);
        }
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"));
        Branch branch = new Branch();
        branch.setCode(code);
        branch.setName(req.name().trim());
        branch.setDepartment(dept);
        branch = branchRepository.save(branch);
        auditLogService.record(admin.getId(), admin.getUsername(), "BRANCH_CREATED", "Branch",
                String.valueOf(branch.getId()), "Created branch " + branch.getCode());
        return new BranchDto(branch.getId(), branch.getCode(), branch.getName(), dept.getId());
    }

    @PostMapping("/semesters")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SemesterDto createSemester(
            @Valid @RequestBody CreateSemesterReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        if (semesterRepository.findByNumber(req.number()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Semester " + req.number() + " already exists");
        }
        Semester sem = new Semester();
        sem.setNumber(req.number());
        sem.setLabel(req.label().trim());
        sem = semesterRepository.save(sem);
        auditLogService.record(admin.getId(), admin.getUsername(), "SEMESTER_CREATED", "Semester",
                String.valueOf(sem.getId()), "Created " + sem.getLabel());
        return new SemesterDto(sem.getId(), sem.getNumber(), sem.getLabel());
    }

    @DeleteMapping("/semesters/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteSemester(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        Semester sem = semesterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found"));
        try {
            semesterRepository.delete(sem);
            semesterRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete semester while subjects or records reference it");
        }
        auditLogService.record(admin.getId(), admin.getUsername(), "SEMESTER_DELETED", "Semester",
                String.valueOf(id), "Deleted " + sem.getLabel());
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SubjectDto createSubject(
            @Valid @RequestBody CreateSubjectReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        String code = req.code().trim().toUpperCase();
        if (subjectRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Subject code already exists: " + code);
        }
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"));
        Semester sem = semesterRepository.findById(req.semesterId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Semester not found"));
        Subject sub = new Subject();
        sub.setCode(code);
        sub.setName(req.name().trim());
        sub.setDepartment(dept);
        sub.setSemester(sem);
        sub.setCredits(req.credits() != null ? req.credits() : 4);
        sub = subjectRepository.save(sub);
        auditLogService.record(admin.getId(), admin.getUsername(), "SUBJECT_CREATED", "Subject",
                String.valueOf(sub.getId()), "Created subject " + sub.getCode() + " - " + sub.getName());
        return new SubjectDto(sub.getId(), sub.getCode(), sub.getName(), dept.getId(), dept.getCode(),
                sem.getId(), sem.getNumber(), sub.getCredits());
    }

    @DeleteMapping("/subjects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteSubject(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        Subject sub = subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
        try {
            subjectRepository.delete(sub);
            subjectRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete subject while papers or timetable entries reference it");
        }
        auditLogService.record(admin.getId(), admin.getUsername(), "SUBJECT_DELETED", "Subject",
                String.valueOf(id), "Deleted subject " + sub.getCode());
    }

    @PostMapping("/years")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AcademicYearDto createAcademicYear(
            @Valid @RequestBody CreateAcademicYearReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        String label = req.yearLabel().trim();
        if (academicYearRepository.findByYearLabel(label).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Academic year already exists: " + label);
        }
        if (req.endYear() < req.startYear()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End year must be >= start year");
        }
        AcademicYear ay = new AcademicYear();
        ay.setYearLabel(label);
        ay.setStartYear(req.startYear());
        ay.setEndYear(req.endYear());
        ay = academicYearRepository.save(ay);
        auditLogService.record(admin.getId(), admin.getUsername(), "ACADEMIC_YEAR_CREATED", "AcademicYear",
                String.valueOf(ay.getId()), "Created academic year " + ay.getYearLabel());
        return new AcademicYearDto(ay.getId(), ay.getYearLabel(), ay.getStartYear(), ay.getEndYear());
    }

    @DeleteMapping("/years/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteAcademicYear(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        AcademicYear ay = academicYearRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Academic year not found"));
        try {
            academicYearRepository.delete(ay);
            academicYearRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete academic year while question papers reference it");
        }
        auditLogService.record(admin.getId(), admin.getUsername(), "ACADEMIC_YEAR_DELETED", "AcademicYear",
                String.valueOf(id), "Deleted academic year " + ay.getYearLabel());
    }

    @PostMapping("/paper-categories")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PaperCategoryDto createPaperCategory(
            @Valid @RequestBody CreatePaperCategoryReq req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        String code = req.code().trim().toUpperCase();
        if (categoryRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Paper category code already exists: " + code);
        }
        PaperCategory cat = new PaperCategory();
        cat.setCode(code);
        cat.setName(req.name().trim());
        cat.setDescription(req.description() != null ? req.description().trim() : null);
        cat = categoryRepository.save(cat);
        auditLogService.record(admin.getId(), admin.getUsername(), "PAPER_CATEGORY_CREATED", "PaperCategory",
                String.valueOf(cat.getId()), "Created category " + cat.getName());
        return new PaperCategoryDto(cat.getId(), cat.getCode(), cat.getName(), cat.getDescription());
    }

    @DeleteMapping("/paper-categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deletePaperCategory(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails admin) {
        PaperCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paper category not found"));
        try {
            categoryRepository.delete(cat);
            categoryRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete category while question papers reference it");
        }
        auditLogService.record(admin.getId(), admin.getUsername(), "PAPER_CATEGORY_DELETED", "PaperCategory",
                String.valueOf(id), "Deleted category " + cat.getName());
    }
}

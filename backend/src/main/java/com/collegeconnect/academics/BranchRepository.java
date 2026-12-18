package com.collegeconnect.academics;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BranchRepository extends JpaRepository<Branch, Long> {
    Optional<Branch> findByCodeIgnoreCase(String code);
    List<Branch> findByDepartmentIdOrderByNameAsc(Long departmentId);
}

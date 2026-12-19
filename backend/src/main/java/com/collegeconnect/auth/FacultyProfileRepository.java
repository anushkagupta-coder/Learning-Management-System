package com.collegeconnect.auth;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FacultyProfileRepository extends JpaRepository<FacultyProfile, Long> {

    @Query("""
            SELECT DISTINCT f FROM FacultyProfile f
            JOIN FETCH f.user
            LEFT JOIN FETCH f.department
            LEFT JOIN FETCH f.assignedSubjects
            WHERE f.user.id = :userId
            """)
    Optional<FacultyProfile> findDetailedByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT DISTINCT f FROM FacultyProfile f
            JOIN FETCH f.user u
            LEFT JOIN FETCH f.department
            LEFT JOIN FETCH f.assignedSubjects
            ORDER BY u.fullName ASC
            """)
    List<FacultyProfile> findAllDetailed();

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
}

package com.collegeconnect.mocktests;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MockTestRepository extends JpaRepository<MockTest, Long> {

    @Query("""
            SELECT t FROM MockTest t
            LEFT JOIN FETCH t.department d
            LEFT JOIN FETCH t.semester s
            LEFT JOIN FETCH t.subject sub
            WHERE (:publishedOnly = false OR t.published = true)
              AND (:category IS NULL OR t.category = :category)
              AND (:departmentId IS NULL OR d IS NULL OR d.id = :departmentId)
              AND (:subjectId IS NULL OR sub IS NULL OR sub.id = :subjectId)
              AND (:search IS NULL OR LOWER(t.title) LIKE :search OR LOWER(COALESCE(t.description, '')) LIKE :search)
            ORDER BY t.createdAt DESC
            """)
    List<MockTest> searchTests(
            @Param("publishedOnly") boolean publishedOnly,
            @Param("category") MockTestCategory category,
            @Param("departmentId") Long departmentId,
            @Param("subjectId") Long subjectId,
            @Param("search") String search);
}

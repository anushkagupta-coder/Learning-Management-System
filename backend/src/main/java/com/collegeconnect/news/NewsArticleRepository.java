package com.collegeconnect.news;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NewsArticleRepository extends JpaRepository<NewsArticle, Long> {

    @Query("""
            SELECT a FROM NewsArticle a
            LEFT JOIN FETCH a.department d
            WHERE (a.scheduledFor IS NULL OR a.scheduledFor <= :now)
              AND (:category IS NULL OR a.category = :category)
              AND (:departmentId IS NULL OR d IS NULL OR d.id = :departmentId)
              AND (:search IS NULL OR LOWER(a.title) LIKE :search OR LOWER(a.summary) LIKE :search OR LOWER(a.content) LIKE :search)
            ORDER BY a.pinned DESC, COALESCE(a.scheduledFor, a.createdAt) DESC
            """)
    List<NewsArticle> searchPublished(
            @Param("now") Instant now,
            @Param("category") NewsCategory category,
            @Param("departmentId") Long departmentId,
            @Param("search") String search);

    @Query("""
            SELECT a FROM NewsArticle a
            LEFT JOIN FETCH a.department d
            WHERE (:category IS NULL OR a.category = :category)
            ORDER BY a.pinned DESC, a.createdAt DESC
            """)
    List<NewsArticle> findAllForAdmin(@Param("category") NewsCategory category);
}

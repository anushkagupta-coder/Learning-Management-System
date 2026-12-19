package com.collegeconnect.placements;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlacementNewsRepository extends JpaRepository<PlacementNews, Long> {

    @Query("""
            SELECT n FROM PlacementNews n
            LEFT JOIN FETCH n.department d
            WHERE (:newsType IS NULL OR n.newsType = :newsType)
              AND (:departmentId IS NULL OR d IS NULL OR d.id = :departmentId)
              AND (:search IS NULL OR LOWER(n.title) LIKE :search OR LOWER(n.companyName) LIKE :search OR LOWER(n.summary) LIKE :search)
            ORDER BY n.pinned DESC, n.applicationDeadline ASC NULLS LAST, n.createdAt DESC
            """)
    List<PlacementNews> searchNews(
            @Param("newsType") PlacementNewsType newsType,
            @Param("departmentId") Long departmentId,
            @Param("search") String search);
}

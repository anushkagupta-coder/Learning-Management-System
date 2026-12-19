package com.collegeconnect.placements;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlacementResourceRepository extends JpaRepository<PlacementResource, Long> {

    @Query("""
            SELECT r FROM PlacementResource r
            WHERE (:category IS NULL OR r.category = :category)
              AND (:difficulty IS NULL OR r.difficulty = :difficulty)
              AND (:search IS NULL OR LOWER(r.title) LIKE :search OR LOWER(r.description) LIKE :search)
            ORDER BY r.category ASC, r.createdAt DESC
            """)
    List<PlacementResource> searchResources(
            @Param("category") PlacementResourceCategory category,
            @Param("difficulty") ResourceDifficulty difficulty,
            @Param("search") String search);
}

package com.collegeconnect.community;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    @Query("""
            SELECT p FROM CommunityPost p
            JOIN FETCH p.author
            LEFT JOIN FETCH p.department d
            WHERE (:subjectTag IS NULL OR LOWER(p.subjectTag) = :subjectTag)
              AND (:departmentId IS NULL OR d.id = :departmentId)
              AND (:solved IS NULL OR p.solved = :solved)
              AND (:search IS NULL OR LOWER(p.title) LIKE :search OR LOWER(p.content) LIKE :search OR LOWER(p.subjectTag) LIKE :search)
            ORDER BY p.pinned DESC, p.createdAt DESC
            """)
    List<CommunityPost> searchPosts(
            @Param("subjectTag") String subjectTag,
            @Param("departmentId") Long departmentId,
            @Param("solved") Boolean solved,
            @Param("search") String search);
}

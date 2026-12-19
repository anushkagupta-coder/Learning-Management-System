package com.collegeconnect.community;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunityReportRepository extends JpaRepository<CommunityReport, Long> {

    @Query("""
            SELECT r FROM CommunityReport r
            LEFT JOIN FETCH r.post p
            LEFT JOIN FETCH p.author
            LEFT JOIN FETCH r.reply rep
            LEFT JOIN FETCH rep.author
            JOIN FETCH r.reporter
            WHERE (:status IS NULL OR r.status = :status)
            ORDER BY r.createdAt DESC
            """)
    List<CommunityReport> findDetailedByStatus(@Param("status") ReportStatus status);

    void deleteByPostId(Long postId);
    void deleteByReplyId(Long replyId);

    @Modifying
    @Query("DELETE FROM CommunityReport r WHERE r.reply.post.id = :postId")
    void deleteByReplyPostId(@Param("postId") Long postId);
}

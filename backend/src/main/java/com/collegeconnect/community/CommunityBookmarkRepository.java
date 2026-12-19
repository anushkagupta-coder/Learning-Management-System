package com.collegeconnect.community;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommunityBookmarkRepository extends JpaRepository<CommunityBookmark, Long> {
    List<CommunityBookmark> findByStudentId(Long studentId);
    Optional<CommunityBookmark> findByStudentIdAndPostId(Long studentId, Long postId);
    void deleteByStudentIdAndPostId(Long studentId, Long postId);
    void deleteByPostId(Long postId);
}

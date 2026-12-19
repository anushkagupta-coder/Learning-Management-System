package com.collegeconnect.news;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NewsBookmarkRepository extends JpaRepository<NewsBookmark, Long> {
    List<NewsBookmark> findByStudentId(Long studentId);
    Optional<NewsBookmark> findByStudentIdAndArticleId(Long studentId, Long articleId);
    void deleteByStudentIdAndArticleId(Long studentId, Long articleId);
    void deleteByArticleId(Long articleId);
}

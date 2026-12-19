package com.collegeconnect.mocktests;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MockTestAnswerRepository extends JpaRepository<MockTestAnswer, Long> {
    void deleteByQuestionId(Long questionId);
}

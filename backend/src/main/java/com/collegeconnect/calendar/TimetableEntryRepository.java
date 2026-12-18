package com.collegeconnect.calendar;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TimetableEntryRepository
        extends JpaRepository<TimetableEntry, Long>, JpaSpecificationExecutor<TimetableEntry> {
}

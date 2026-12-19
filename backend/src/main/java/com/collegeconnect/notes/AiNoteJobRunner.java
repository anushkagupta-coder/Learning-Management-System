package com.collegeconnect.notes;

import com.collegeconnect.common.storage.StorageService;
import com.collegeconnect.notes.PdfTextExtractor.PageText;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AiNoteJobRunner {

    private static final Logger log = LoggerFactory.getLogger(AiNoteJobRunner.class);

    private final AiNoteJobRepository jobRepository;
    private final StudyNoteRepository noteRepository;
    private final StorageService storageService;
    private final PdfTextExtractor pdfTextExtractor;
    private final NotesAiEngine aiEngine;

    public AiNoteJobRunner(
            AiNoteJobRepository jobRepository,
            StudyNoteRepository noteRepository,
            StorageService storageService,
            PdfTextExtractor pdfTextExtractor,
            NotesAiEngine aiEngine) {
        this.jobRepository = jobRepository;
        this.noteRepository = noteRepository;
        this.storageService = storageService;
        this.pdfTextExtractor = pdfTextExtractor;
        this.aiEngine = aiEngine;
    }

    @Async
    @Transactional
    public void processJobAsync(Long jobId) {
        AiNoteJob job = jobRepository.findById(jobId).orElse(null);
        if (job == null) {
            return;
        }
        try {
            job.setStatus(AiJobStatus.PROCESSING);
            jobRepository.save(job);

            StudyNote note = noteRepository.findById(job.getNote().getId()).orElseThrow();
            // Initialize lazy subject name while inside transaction
            note.getSubject().getName();

            Resource pdf = storageService.loadAsResource(note.getStorageKey());
            List<PageText> pages = pdfTextExtractor.extractPages(pdf);

            String resultJson = aiEngine.generateJson(
                    note, pages, job.getJobType(), job.getPromptOrQuestion(), job.getDifficulty());

            job.setResultJson(resultJson);
            job.setStatus(AiJobStatus.COMPLETED);
            job.setCompletedAt(Instant.now());
            jobRepository.save(job);
        } catch (Exception ex) {
            log.error("AI note job {} failed: {}", jobId, ex.getMessage(), ex);
            job.setStatus(AiJobStatus.FAILED);
            job.setErrorMessage(ex.getMessage() != null ? ex.getMessage() : "AI processing failed");
            job.setCompletedAt(Instant.now());
            jobRepository.save(job);
        }
    }
}

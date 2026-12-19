package com.collegeconnect.notes;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

@Component
public class PdfTextExtractor {

    public record PageText(int pageNumber, String text) {}

    public List<PageText> extractPages(Resource pdfResource) throws IOException {
        byte[] bytes;
        try (InputStream in = pdfResource.getInputStream()) {
            bytes = in.readAllBytes();
        }
        List<PageText> pages = new ArrayList<>();
        try (PDDocument doc = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            int total = doc.getNumberOfPages();
            for (int page = 1; page <= total; page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String raw = stripper.getText(doc);
                String cleaned = raw == null ? "" : raw.replaceAll("\\s+", " ").trim();
                pages.add(new PageText(page, cleaned));
            }
        }
        return pages;
    }
}

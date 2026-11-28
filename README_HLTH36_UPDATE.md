# ClinicalQA – HLTH-36 foundation update

This update preserves the existing React + Vite frontend and FastAPI backend while correcting foundational retrieval and provenance issues.

## Changes made

- Patient vectors are now indexed with a patient ownership ID.
- Patient retrieval requires a patient ID and filters by ownership before returning evidence. It fails closed if no patient ID is supplied.
- Retrieval searches the full FAISS index before applying the patient filter, avoiding missed matches caused by filtering only a small top-k candidate set.
- PDF extraction now retains actual 1-based PDF page numbers.
- Document chunks store source document ID, chunk ID, chunk index, and page range in metadata.
- Background extraction opens and closes its own SQLAlchemy session instead of reusing the request-scoped session.
- Uploads are restricted to PDF files and enforce the configured `MAX_FILE_SIZE`.
- The RAG prompt requires evidence labels (`[E1]`, `[E2]`, ...) and instructs the model to abstain when the record does not support an answer.
- Retrieval similarity is no longer artificially boosted and is not described as calibrated clinical answer correctness.
- Database table creation explicitly imports conversation and prescription models too.

## Important migration step

The old FAISS index does not contain patient ownership metadata. Back up `backend/data/vectors/`, then run the rebuild script from the backend directory:

```bash
python rebuild_patient_index.py
```

It rebuilds the patient index from existing `DocumentChunk` database rows. Legacy chunks with missing page values remain page-unknown; re-upload/reprocess those PDFs to obtain accurate page-level provenance.

## Run

Activate your existing virtual environment, then:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend remains unchanged in this first backend foundation pass.

## Current limitations / next implementation pass

- Existing patient, history, upload, and evidence routes still need consistent authentication and role-based authorization. Do not expose this build to real patient data or production use until that is addressed.
- Evidence currently identifies source and page at chunk level. Sentence-level evidence span extraction and strict sentence-to-claim validation are the next HLTH-36 implementation step.
- Attribution precision/recall evaluation against gold evidence spans is not yet implemented.
- Held-out correctness, attribution, abstention, and boundary/failure-case evaluation is not yet run.
- Scanned PDFs need OCR; unsupported non-PDF formats and DICOM/MRI image analysis are not implemented.
- Existing legacy vectors must be rebuilt as described above before patient-specific retrieval will return them.

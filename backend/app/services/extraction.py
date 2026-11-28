import os
import json
import pdfplumber
from groq import Groq
from app.core.config import settings
from app.models.document import Document, DocumentChunk
from app.models.prescription import Prescription
from app.services.singleton import vector_store

groq_client = Groq(api_key=settings.GROQ_API_KEY)

PRESCRIPTION_PROMPT = """Extract prescription information from the medical document below.
Respond with ONLY valid JSON in this exact format:
{{"medications":[{{"name":"","dosage":"","frequency":"","duration":""}}],"diagnosis":"","notes":""}}
If no prescription info exists, respond: {{"medications":[]}}

Document:
{text}"""


def extract_pages(filepath: str):
    """Return page-preserving PDF text. Page numbers are 1-based source pages."""
    if not filepath.lower().endswith(".pdf"):
        raise ValueError("Only PDF documents are supported for text extraction")
    pages = []
    with pdfplumber.open(filepath) as pdf:
        for page_number, page in enumerate(pdf.pages, start=1):
            pages.append({"page": page_number, "text": page.extract_text() or ""})
    return pages


def extract_text(filepath: str) -> str:
    return "\\n".join(p["text"] for p in extract_pages(filepath))


def build_page_chunks(pages, chunk_size=800, overlap=200):
    """Create chunks without losing the true page provenance."""
    chunks = []
    step = chunk_size - overlap
    for page in pages:
        text = page["text"].strip()
        if not text:
            continue
        for offset in range(0, len(text), step):
            content = text[offset:offset + chunk_size].strip()
            if content:
                chunks.append({
                    "content": content,
                    "start_page": page["page"],
                    "end_page": page["page"],
                })
    return chunks


def extract_prescription_llm(text: str) -> dict:
    if not text.strip():
        return {"medications": []}

    # Escape curly braces in the document text so they don't break the .format() call
    safe_text = text[:6000].replace("{", "{{").replace("}", "}}")

    try:
        resp = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[{"role": "user", "content": PRESCRIPTION_PROMPT.format(text=safe_text)}],
            temperature=0.1,
        )
        raw = resp.choices[0].message.content
        print(f"[extraction] RAW RESPONSE: {repr(raw)}")
        print(f"[extraction] Finish reason: {resp.choices[0].finish_reason}")

        # Clean and parse
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
            cleaned = cleaned.strip()

        parsed = json.loads(cleaned)

        # Handle double-encoded JSON
        if isinstance(parsed, str):
            parsed = json.loads(parsed)

        if isinstance(parsed, dict):
            return parsed

        print(f"[extraction] Parsed result is not a dict: {type(parsed)}")
        return {"medications": []}

    except json.JSONDecodeError as e:
        print(f"[extraction] JSON parse error: {e}")
        # Try to find JSON in the response
        try:
            start = raw.find("{")
            end = raw.rfind("}")
            if start != -1 and end > start:
                parsed = json.loads(raw[start:end + 1])
                if isinstance(parsed, dict):
                    return parsed
        except Exception:
            pass
        return {"medications": []}
    except Exception as e:
        print(f"[extraction] LLM error: {type(e).__name__}: {e}")
        return {"medications": []}


def extract_and_store_prescription(doc_id: int):
    """Background entry point: create and close its own DB session."""
    from datetime import datetime
    from app.core.database import SessionLocal

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            return

        pages = extract_pages(doc.file_path)
        text = "\\n".join(page["text"] for page in pages)
        if not text.strip():
            raise ValueError("No selectable text found in PDF; OCR may be required")

        doc.extracted_text = text
        doc.pages = len(pages)
        doc.processed_date = datetime.utcnow()

        prescription_data = extract_prescription_llm(text)
        if prescription_data.get("medications"):
            presc = Prescription(
                prescription_id=f"RX{os.urandom(4).hex()}",
                patient_id=doc.patient_id,
                doctor_id=None,
                medications=prescription_data["medications"],
                diagnosis=prescription_data.get("diagnosis", ""),
                notes=prescription_data.get("notes", ""),
                source="extracted",
                source_document_id=doc.id,
            )
            db.add(presc)

        chunk_records = build_page_chunks(pages)
        indexed_texts, metadata = [], []
        for index, item in enumerate(chunk_records):
            chunk = DocumentChunk(
                document_id=doc.id,
                chunk_index=index,
                content=item["content"],
                start_page=item["start_page"],
                end_page=item["end_page"],
                chunk_metadata={"source": doc.file_name, "document_id": doc.document_id},
            )
            db.add(chunk)
            db.flush()
            indexed_texts.append(item["content"])
            metadata.append({
                "doc_id": doc.id,
                "document_id": doc.document_id,
                "chunk_id": chunk.id,
                "chunk_index": index,
                "source": doc.file_name,
                "page": item["start_page"],
                "start_page": item["start_page"],
                "end_page": item["end_page"],
            })

        db.flush()
        if indexed_texts:
            vector_store.add(indexed_texts, metadata, patient_id=doc.patient_id)

        doc.is_processed = True
        doc.doc_metadata = {
            **(doc.doc_metadata or {}),
            "extraction_status": "completed",
            "chunk_count": len(indexed_texts),
        }
        db.commit()
    except Exception as exc:
        db.rollback()
        failed_doc = db.query(Document).filter(Document.id == doc_id).first()
        if failed_doc:
            failed_doc.is_processed = False
            failed_doc.doc_metadata = {
                **(failed_doc.doc_metadata or {}),
                "extraction_status": "failed",
                "extraction_error": str(exc)[:500],
            }
            db.commit()
        print(f"[extraction] Failed for document {doc_id}: {type(exc).__name__}: {exc}")
    finally:
        db.close()

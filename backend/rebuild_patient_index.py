"""Rebuild the FAISS patient index with patient ownership metadata.

Run from the backend directory after applying the ClinicalQA HLTH-36 update:
    python rebuild_patient_index.py

Back up data/vectors/ before running. Existing DocumentChunk rows are reused;
legacy chunks may not have reliable page numbers, so those remain unknown.
"""
import faiss

from app.core.database import SessionLocal
from app.models.document import Document, DocumentChunk
from app.services.singleton import vector_store


def main():
    db = SessionLocal()
    try:
        vector_store.patient_index = faiss.IndexFlatL2(vector_store.dim)
        vector_store.patient_texts = []
        vector_store.patient_metadata = []

        rows = (
            db.query(DocumentChunk, Document)
            .join(Document, DocumentChunk.document_id == Document.id)
            .order_by(Document.patient_id, Document.id, DocumentChunk.chunk_index)
            .all()
        )

        grouped = {}
        for chunk, document in rows:
            grouped.setdefault(document.patient_id, []).append((chunk, document))

        for patient_id, items in grouped.items():
            texts = [chunk.content for chunk, _ in items]
            metadata = []
            for chunk, document in items:
                metadata.append({
                    "doc_id": document.id,
                    "document_id": document.document_id,
                    "chunk_id": chunk.id,
                    "chunk_index": chunk.chunk_index,
                    "source": document.file_name,
                    "page": chunk.start_page,
                    "start_page": chunk.start_page,
                    "end_page": chunk.end_page,
                })
            vector_store.add_patient(texts, metadata, patient_id=patient_id)

        print(
            f"Rebuilt patient index: {vector_store.patient_index.ntotal} chunks "
            f"across {len(grouped)} patients."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()

import os
import uuid
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.models.document import Document
from app.models.patient import Patient
from app.services.extraction import extract_and_store_prescription

router = APIRouter()


@router.post("/{patient_id}")
async def upload_document(
    patient_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    document_type: str = Form("other"),
    db: Session = Depends(get_db),
):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(404, "Patient not found")

    doc_id = str(uuid.uuid4())
    original_name = file.filename or "uploaded.pdf"
    ext = os.path.splitext(original_name)[1].lower()
    if ext != ".pdf" or file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=400, detail="Only PDF files are currently supported.")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    filepath = os.path.join(settings.UPLOAD_DIR, f"{doc_id}.pdf")
    size = 0
    try:
        with open(filepath, "wb") as f:
            while True:
                chunk = file.file.read(1024 * 1024)
                if not chunk:
                    break
                size += len(chunk)
                if size > settings.MAX_FILE_SIZE:
                    f.close()
                    os.remove(filepath)
                    raise HTTPException(status_code=413, detail="File exceeds the maximum upload size.")
                f.write(chunk)
    except Exception:
        if os.path.exists(filepath):
            os.remove(filepath)
        raise

    doc = Document(
        document_id=doc_id,
        patient_id=patient.id,
        file_name=original_name,
        file_path=filepath,
        file_size=size,
        file_type=file.content_type,
        document_type=document_type,
        is_processed=False,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(extract_and_store_prescription, doc.id)

    return {"document_id": doc_id, "status": "processing"}

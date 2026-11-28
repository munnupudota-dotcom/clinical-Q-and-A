from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.patient import Patient
from app.models.timeline import TimelineEvent
from app.models.prescription import Prescription

router = APIRouter()


@router.get("/timeline/{patient_id}")
async def get_timeline(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(404, "Patient not found")

    events = []

    # Prescriptions → timeline events
    prescriptions = db.query(Prescription).filter(
        Prescription.patient_id == patient.id
    ).all()
    for p in prescriptions:
        events.append({
            "id": f"rx_{p.id}",
            "type": "medication",
            "title": f"Prescription {p.prescription_id}",
            "description": p.diagnosis or "Prescription",
            "date": p.prescribed_at.isoformat() if p.prescribed_at else "",
            "medications": p.medications or [],
            "details": [
                f"{m.get('name', '')} {m.get('dosage', '')} - {m.get('frequency', '')}".strip()
                for m in (p.medications or [])
            ],
        })

    # Manual timeline events
    db_events = db.query(TimelineEvent).filter(
        TimelineEvent.patient_id == patient.id
    ).all()
    for e in db_events:
        events.append({
            "id": f"ev_{e.id}",
            "type": e.event_type,
            "title": e.title,
            "description": e.description or "",
            "date": e.event_date or "",
            "details": e.details or [],
        })

    events.sort(key=lambda x: x["date"], reverse=True)
    return events


@router.get("/documents/{patient_id}")
async def get_documents(patient_id: str, db: Session = Depends(get_db)):
    from app.models.document import Document
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(404, "Patient not found")
    docs = db.query(Document).filter(Document.patient_id == patient.id).all()
    return [
        {
            "id": d.id,
            "document_id": d.document_id,
            "file_name": d.file_name,
            "document_type": d.document_type,
            "is_processed": d.is_processed,
            "upload_date": d.upload_date.isoformat() if d.upload_date else None,
        }
        for d in docs
    ]

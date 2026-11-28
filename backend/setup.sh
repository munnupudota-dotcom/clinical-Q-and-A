#!/bin/bash

echo "🔧 Creating ClinicalQA backend files..."

mkdir -p data/uploads data/vectors

# ============================================
# PHASE 2: DATABASE UPGRADE
# ============================================

echo "📦 Phase 2: Database models..."

cat > app/models/prescription.py << 'EOF'
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    prescription_id = Column(String, unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    consultation_id = Column(Integer, ForeignKey("consultations.id"), nullable=True)

    medications = Column(JSON, default=list)
    diagnosis = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    prescribed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    valid_until = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    source = Column(String, default="manual")
    source_document_id = Column(Integer, ForeignKey("documents.id"), nullable=True)
    extraction_confidence = Column(Integer, nullable=True)

    patient = relationship("Patient", back_populates="prescriptions")
    doctor = relationship("Doctor", back_populates="prescriptions")
EOF

cat > app/models/__init__.py << 'EOF'
from app.models.user import User, UserRole
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.admin import Admin
from app.models.document import Document, DocumentChunk
from app.models.consultation import Consultation
from app.models.timeline import TimelineEvent
from app.models.prescription import Prescription

__all__ = [
    "User", "UserRole",
    "Patient", "Doctor", "Admin",
    "Document", "DocumentChunk",
    "Consultation",
    "TimelineEvent",
    "Prescription",
]
EOF

# ============================================
# PHASE 4: RAG SERVICES
# ============================================

echo "🔍 Phase 4: Embedding + vector store..."

cat > app/services/embedding.py << 'EOF'
import os
import requests
import numpy as np
from typing import List

HF_API_URL = "https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/all-MiniLM-L6-v2"


class EmbeddingService:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("HF_API_KEY", "")
        self.headers = {"Authorization": f"Bearer {self.api_key}"}

    def embed(self, texts: List[str]) -> np.ndarray:
        if not texts:
            return np.zeros((0, 384), dtype="float32")
        response = requests.post(
            HF_API_URL,
            headers=self.headers,
            json={"inputs": texts, "options": {"wait_for_model": True}},
            timeout=60,
        )
        if response.status_code != 200:
            raise Exception(f"HF API error ({response.status_code}): {response.text}")
        return np.array(response.json(), dtype="float32")
EOF

cat > app/services/vector_store.py << 'EOF'
import os
import faiss
import numpy as np
from app.services.embedding import EmbeddingService


class VectorStore:
    def __init__(self, dim: int = 384, path: str = "./data/vectors"):
        self.dim = dim
        self.path = path
        self.embedder = EmbeddingService()
        os.makedirs(path, exist_ok=True)
        self.index = faiss.IndexFlatL2(dim)
        self.texts = []
        self.metadata = []

    def add(self, texts, metadata):
        if not texts:
            return
        embeddings = self.embedder.embed(texts)
        if embeddings.size == 0:
            return
        self.index.add(embeddings)
        self.texts.extend(texts)
        self.metadata.extend(metadata)

    def search(self, query: str, k: int = 5):
        if self.index.ntotal == 0:
            return []
        q = self.embedder.embed([query])
        if q.size == 0:
            return []
        distances, indices = self.index.search(q, min(k, self.index.ntotal))
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx < len(self.texts):
                results.append({
                    "text": self.texts[idx],
                    "metadata": self.metadata[idx],
                    "score": float(1 / (1 + dist)),
                })
        return results
EOF

# ============================================
# PHASE 5: EXTRACTION SERVICE
# ============================================

echo "🧠 Phase 5: Document + prescription extraction..."

cat > app/services/extraction.py << 'EOF'
import os
import json
import pdfplumber
from groq import Groq
from app.core.config import settings
from app.models.document import Document, DocumentChunk
from app.models.prescription import Prescription
from app.services.vector_store import VectorStore

groq_client = Groq(api_key=settings.GROQ_API_KEY)
vector_store = VectorStore()

PRESCRIPTION_PROMPT = """Extract prescription information from the following medical document.
Return ONLY valid JSON in this exact format:
{"medications":[{"name":"","dosage":"","frequency":"","duration":""}],"diagnosis":"","notes":""}
If there is no prescription info, return {"medications":[]}.

Document:
{text}"""


def extract_text(filepath: str) -> str:
    if filepath.lower().endswith(".pdf"):
        text = ""
        try:
            with pdfplumber.open(filepath) as pdf:
                for page in pdf.pages:
                    text += (page.extract_text() or "") + "\n"
        except Exception as e:
            print(f"PDF extraction error: {e}")
        return text
    return ""


def extract_prescription_llm(text: str) -> dict:
    if not text.strip():
        return {"medications": []}
    try:
        resp = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[{"role": "user", "content": PRESCRIPTION_PROMPT.format(text=text[:6000])}],
            temperature=0.1,
        )
        content = resp.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1].replace("json", "").strip()
        return json.loads(content)
    except Exception as e:
        print(f"LLM extraction error: {e}")
        return {"medications": []}


def extract_and_store_prescription(doc_id: int, db):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        return

    text = extract_text(doc.file_path)
    doc.extracted_text = text
    doc.is_processed = True

    prescription_data = extract_prescription_llm(text)
    if prescription_data.get("medications"):
        presc = Prescription(
            prescription_id=f"RX{os.urandom(4).hex()}",
            patient_id=doc.patient_id,
            doctor_id=1,
            medications=prescription_data["medications"],
            diagnosis=prescription_data.get("diagnosis", ""),
            notes=prescription_data.get("notes", ""),
            source="extracted",
            source_document_id=doc.id,
        )
        db.add(presc)

    chunks = [text[i:i + 800] for i in range(0, len(text), 600)]
    for i, chunk in enumerate(chunks):
        db.add(DocumentChunk(
            document_id=doc.id,
            chunk_index=i,
            content=chunk,
            chunk_metadata={"source": doc.file_name},
        ))

    metadata = [{"doc_id": doc.id, "source": doc.file_name, "page": i // 2 + 1} for i in range(len(chunks))]
    try:
        vector_store.add(chunks, metadata)
    except Exception as e:
        print(f"Vector store error: {e}")

    db.commit()
EOF

# ============================================
# PHASE 3: UPLOAD API
# ============================================

echo "📄 Phase 3: Upload API..."

cat > app/api/upload.py << 'EOF'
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
    ext = os.path.splitext(file.filename)[1]
    filepath = os.path.join(settings.UPLOAD_DIR, f"{doc_id}{ext}")
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    doc = Document(
        document_id=doc_id,
        patient_id=patient.id,
        file_name=file.filename,
        file_path=filepath,
        file_size=os.path.getsize(filepath),
        file_type=file.content_type,
        document_type=document_type,
        is_processed=False,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    background_tasks.add_task(extract_and_store_prescription, doc.id, db)

    return {"document_id": doc_id, "status": "processing"}
EOF

# ============================================
# PHASE 5: RAG CHAT API
# ============================================

echo "💬 Phase 5: RAG chat API..."

cat > app/api/chat.py << 'EOF'
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from groq import Groq
from app.core.database import get_db
from app.core.config import settings
from app.models.patient import Patient
from app.schemas.chat import ChatRequest, ChatResponse, Evidence
from app.services.vector_store import VectorStore

router = APIRouter()
groq_client = Groq(api_key=settings.GROQ_API_KEY)
vector_store = VectorStore()

SYSTEM_PROMPT = """You are the ClinicalQA clinical assistant.
Answer ONLY based on the provided evidence.
If evidence is insufficient, say "Not enough evidence found".
Include key values like dates and numbers.
Evidence:
{context}"""


@router.post("/{patient_id}", response_model=ChatResponse)
async def chat(patient_id: str, request: ChatRequest, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        return ChatResponse(
            answer="Patient not found",
            evidence=[],
            confidence=0,
            conversation_id="",
            timestamp=datetime.utcnow(),
        )

    results = vector_store.search(request.message, k=5)
    context = "\n---\n".join([f"[{r['metadata'].get('source', 'unknown')}]\n{r['text']}" for r in results])

    try:
        resp = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT.format(context=context)},
                {"role": "user", "content": request.message},
            ],
            temperature=0.2,
        )
        answer = resp.choices[0].message.content
    except Exception as e:
        answer = f"LLM call failed: {str(e)}"

    evidence = [
        Evidence(
            source=r["metadata"].get("source", "unknown"),
            page=r["metadata"].get("page", 1),
            text=r["text"][:200],
            confidence=r["score"],
        )
        for r in results
    ]
    confidence = round(sum(r["score"] for r in results) / len(results) * 100, 1) if results else 40.0

    return ChatResponse(
        answer=answer,
        evidence=evidence,
        confidence=confidence,
        conversation_id=f"conv_{int(datetime.utcnow().timestamp())}",
        timestamp=datetime.utcnow(),
    )
EOF

# ============================================
# UPDATE: config.py, patient.py, doctor.py, main.py
# ============================================

echo "🔧 Updating core config + models + main..."

cat > app/core/config.py << 'EOF'
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    APP_NAME = os.getenv("APP_NAME", "ClinicalQA")
    APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
    DEBUG = os.getenv("DEBUG", "True").lower() == "true"

    SECRET_KEY = os.getenv("SECRET_KEY", "change-me")
    ALGORITHM = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

    DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./clinicalqa.db")

    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    HF_API_KEY = os.getenv("HF_API_KEY", "")

    UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./data/uploads")
    MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", "52428800"))

    CORS_ORIGINS = os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
    ).split(",")


settings = Settings()
EOF

cat > app/main.py << 'EOF'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.core.config import settings
from app.core.database import create_tables
from app.api import auth, patients, chat, upload

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting ClinicalQA API...")
    create_tables()
    logger.info("Database tables created.")
    yield
    logger.info("Shutting down ClinicalQA API...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Clinical Question Answering System with RAG + AI Agent",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(patients.router, prefix="/api/patients", tags=["Patients"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(upload.router, prefix="/api/upload", tags=["Upload"])


@app.get("/")
async def root():
    return {"message": f"Welcome to {settings.APP_NAME} API", "version": settings.APP_VERSION, "docs": "/docs"}


@app.get("/health")
async def health():
    return {"status": "healthy", "service": settings.APP_NAME}
EOF

# ============================================
# .env UPDATE
# ============================================

echo "🔑 Writing .env..."

cat > .env << 'EOF'
APP_NAME=ClinicalQA
APP_VERSION=1.0.0
DEBUG=True

SECRET_KEY=clinicalqa-secret-key-change-this-in-production-2024
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7

DATABASE_URL=sqlite:///./clinicalqa.db

GROQ_API_KEY=your-groq-api-key-here
GROQ_MODEL=llama-3.3-70b-versatile
HF_API_KEY=your-huggingface-api-key-here

UPLOAD_DIR=./data/uploads
MAX_FILE_SIZE=52428800

CORS_ORIGINS=http://localhost:3000,http://localhost:5173
EOF

echo ""
echo "✅ All files created!"
echo ""
echo "Next steps:"
echo "1. Add app/models/patient.py and doctor.py relationships (see below)"
echo "2. pip install groq pdfplumber sentence-transformers faiss-cpu requests"
echo "3. Add your GROQ_API_KEY and HF_API_KEY to .env"
echo "4. Run: uvicorn app.main:app --reload"

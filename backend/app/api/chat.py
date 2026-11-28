
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from groq import Groq

from app.core.database import get_db
from app.core.config import settings
from app.models.patient import Patient
from app.models.conversation import Conversation
from app.schemas.chat import ChatRequest, ChatResponse, Evidence
from app.services.singleton import vector_store


router = APIRouter()

groq_client = Groq(api_key=settings.GROQ_API_KEY)


# --------------------------------------------------
# SYSTEM PROMPTS
# --------------------------------------------------

SYSTEM_PROMPT_PATIENT = """You are the ClinicalQA clinical assistant.

You are a clinical record question-answering system.

Use ONLY the supplied patient-record evidence.
Never use outside medical knowledge to fill gaps.

Every factual sentence must end with one or more evidence
labels such as [E1] or [E1, E2].

A label must refer to evidence that directly supports
that sentence.

If the evidence does not support an answer, or only
partially supports it, explicitly abstain:

"I couldn't find sufficient supporting information
in this patient's records."

Do not infer diagnoses, causation, or treatment recommendations.

Be concise and preserve dates, units, and dosages exactly
as recorded.

Evidence:
{context}
"""


SYSTEM_PROMPT_META = """You are ClinicalQA, a clinical AI assistant
that helps doctors analyze patient medical records.

You can:
- Answer questions about patient diagnoses, medications,
  lab results, and timeline.
- Extract and summarize prescriptions.
- Provide evidence-based answers with source attribution.

Respond in a friendly, professional tone.
"""


SYSTEM_PROMPT_OFF_TOPIC = """You are ClinicalQA, a clinical AI assistant.

Politely explain that you can only help with clinical
questions about patient records.

Keep it under 2 sentences.
"""


# --------------------------------------------------
# INTENT CLASSIFICATION
# --------------------------------------------------

def classify_intent(message: str) -> str:
    text = message.strip().lower()

    greetings = {
        "hi",
        "hello",
        "hey",
        "hello there",
        "good morning",
        "good afternoon",
        "good evening",
        "thanks",
        "thank you",
        "bye",
    }

    if text in greetings:
        return "greeting"

    meta_phrases = (
        "what can you do",
        "who are you",
        "your capabilities",
        "what is clinicalqa",
    )

    if any(phrase in text for phrase in meta_phrases):
        return "meta"

    return "patient_data"


# --------------------------------------------------
# DIRECT RESPONSE GENERATION
# --------------------------------------------------

def generate_direct_response(
    system_prompt: str,
    message: str,
    fallback: str = "",
) -> str:

    try:
        resp = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": message,
                },
            ],
            temperature=0.6,
            max_tokens=300,
        )

        answer = (resp.choices[0].message.content or "").strip()

        if answer:
            return answer

        return fallback or (
            "Hello! How can I help you with patient records today?"
        )

    except Exception as e:
        print(f"[direct] error: {type(e).__name__}: {e}")

        return fallback or (
            "Hello! How can I help you with patient records today?"
        )


# --------------------------------------------------
# CHAT ENDPOINT
# --------------------------------------------------

@router.post("/{patient_id}", response_model=ChatResponse)
async def chat(
    patient_id: str,
    request: ChatRequest,
    db: Session = Depends(get_db),
):

    # Find patient
    patient = (
        db.query(Patient)
        .filter(Patient.patient_id == patient_id)
        .first()
    )

    if not patient:
        return ChatResponse(
            answer="Patient not found.",
            evidence=[],
            confidence=0.0,
            conversation_id="",
            timestamp=datetime.utcnow(),
        )

    # Classify intent without an LLM call
    intent = classify_intent(request.message)

    print(
        f"[chat] intent = {intent} | "
        f"query = {request.message[:60]!r}"
    )

    # --------------------------------------------------
    # GREETING
    # --------------------------------------------------

    if intent == "greeting":
        return ChatResponse(
            answer=(
                "Hello! I'm ClinicalQA. I can help you find "
                "information in patient records with supporting evidence."
            ),
            evidence=[],
            confidence=0.0,
            conversation_id=f"conv_{int(datetime.utcnow().timestamp())}",
            timestamp=datetime.utcnow(),
        )

    # --------------------------------------------------
    # META QUESTIONS
    # --------------------------------------------------

    if intent == "meta":

        answer = generate_direct_response(
            SYSTEM_PROMPT_META,
            request.message,
            fallback=(
                "I'm ClinicalQA. I answer clinical questions from "
                "patient records, extract prescriptions, and cite sources."
            ),
        )

        return ChatResponse(
            answer=answer,
            evidence=[],
            confidence=0.0,
            conversation_id=f"conv_{int(datetime.utcnow().timestamp())}",
            timestamp=datetime.utcnow(),
        )

    # --------------------------------------------------
    # OFF-TOPIC QUESTIONS
    # --------------------------------------------------

    if intent == "off_topic":

        answer = generate_direct_response(
            SYSTEM_PROMPT_OFF_TOPIC,
            request.message,
            fallback=(
                "I can only help with clinical questions "
                "about patient records."
            ),
        )

        return ChatResponse(
            answer=answer,
            evidence=[],
            confidence=0.0,
            conversation_id=f"conv_{int(datetime.utcnow().timestamp())}",
            timestamp=datetime.utcnow(),
        )

    # --------------------------------------------------
    # PATIENT DATA - RAG PIPELINE
    # --------------------------------------------------

    results = vector_store.search(
        request.message,
        patient_id=patient.id,
        k=5,
    )

    if not results:

        answer = (
            "I couldn't find any relevant information "
            "in this patient's records. "
            "Please upload the related documents first."
        )

        return ChatResponse(
            answer=answer,
            evidence=[],
            confidence=0.0,
            conversation_id=f"conv_{int(datetime.utcnow().timestamp())}",
            timestamp=datetime.utcnow(),
        )

    # Build evidence context
    context = "\n---\n".join(
        [
            (
                f"[E{i + 1}] "
                f"Source: {r['metadata'].get('source', 'unknown')}; "
                f"page: {r['metadata'].get('page', 'unknown')}\n"
                f"{r['text']}"
            )
            for i, r in enumerate(results)
        ]
    )

    # --------------------------------------------------
    # GROQ LLM GENERATION
    # --------------------------------------------------

    try:

        resp = groq_client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT_PATIENT.format(
                        context=context
                    ),
                },
                {
                    "role": "user",
                    "content": request.message,
                },
            ],
            temperature=0.2,
            max_tokens=1000,
        )

        answer = (
            resp.choices[0].message.content or ""
        ).strip()

        if not answer:
            answer = (
                "I couldn't find sufficient supporting "
                "information in this patient's records."
            )

    except Exception as e:

        print(
            f"[chat] LLM generation failed: "
            f"{type(e).__name__}: {e}"
        )

        answer = (
            "I couldn't generate a reliable evidence-based answer. "
            "Please try again."
        )

    # --------------------------------------------------
    # EVIDENCE RESPONSE
    # --------------------------------------------------

    evidence = []

    for r in results:

        evidence.append(
            Evidence(
                source=r["metadata"].get("source", "unknown"),
                page=r["metadata"].get("page", 1),
                text=r["text"][:200],
                confidence=r["score"],
            )
        )

    # Retrieval similarity is not calibrated clinical confidence.
    confidence = 0.0

    conversation_id = (
        f"conv_{int(datetime.utcnow().timestamp())}"
    )

    # --------------------------------------------------
    # SAVE CONVERSATION
    # --------------------------------------------------

    conv = Conversation(
        conversation_id=conversation_id,
        patient_id=patient.id,
        question=request.message,
        answer=answer,
        evidence=[
            e.model_dump() for e in evidence
        ],
        confidence=confidence,
    )

    db.add(conv)
    db.commit()

    return ChatResponse(
        answer=answer,
        evidence=evidence,
        confidence=confidence,
        conversation_id=conversation_id,
        timestamp=datetime.utcnow(),
    )


# --------------------------------------------------
# ALL CONVERSATION HISTORY
# --------------------------------------------------

@router.get("/history/all")
async def get_all_history(
    db: Session = Depends(get_db),
):

    convs = (
        db.query(Conversation)
        .order_by(Conversation.created_at.desc())
        .limit(100)
        .all()
    )

    result = []

    for c in convs:

        patient = (
            db.query(Patient)
            .filter(Patient.id == c.patient_id)
            .first()
        )

        result.append(
            {
                "id": c.id,
                "conversation_id": c.conversation_id,
                "patient_id": (
                    patient.patient_id if patient else "unknown"
                ),
                "patient_name": (
                    f"{patient.first_name} {patient.last_name}"
                    if patient else "Unknown"
                ),
                "question": c.question,
                "answer": c.answer,
                "evidence": c.evidence or [],
                "confidence": c.confidence,
                "created_at": (
                    c.created_at.isoformat()
                    if c.created_at else None
                ),
            }
        )

    return result


# --------------------------------------------------
# PATIENT-SPECIFIC CONVERSATION HISTORY
# --------------------------------------------------

@router.get("/{patient_id}/history")
async def get_patient_history(
    patient_id: str,
    db: Session = Depends(get_db),
):

    patient = (
        db.query(Patient)
        .filter(Patient.patient_id == patient_id)
        .first()
    )

    if not patient:
        return []

    convs = (
        db.query(Conversation)
        .filter(Conversation.patient_id == patient.id)
        .order_by(Conversation.created_at.desc())
        .all()
    )

    return [
        {
            "id": c.id,
            "conversation_id": c.conversation_id,
            "patient_id": patient_id,
            "patient_name": (
                f"{patient.first_name} {patient.last_name}"
            ),
            "question": c.question,
            "answer": c.answer,
            "evidence": c.evidence or [],
            "confidence": c.confidence,
            "created_at": (
                c.created_at.isoformat()
                if c.created_at else None
            ),
        }
        for c in convs
    ]

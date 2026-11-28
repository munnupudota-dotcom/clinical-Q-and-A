from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class ChatRequest(BaseModel):
    message: str
    patient_id: str

class Evidence(BaseModel):
    source: str
    page: int
    paragraph: Optional[int] = 1
    text: str
    confidence: float

class ChatResponse(BaseModel):
    answer: str
    evidence: List[Evidence] = []
    confidence: float
    conversation_id: str
    timestamp: datetime

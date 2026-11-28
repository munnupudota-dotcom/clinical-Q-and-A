from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

class Consultation(Base):
    __tablename__ = "consultations"
    
    id = Column(Integer, primary_key=True, index=True)
    consultation_id = Column(String, unique=True, index=True, nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    date = Column(DateTime(timezone=True), server_default=func.now())
    symptoms = Column(JSON, default=list)
    diagnosis = Column(Text, nullable=True)
    prescription = Column(JSON, default=dict)
    notes = Column(Text, nullable=True)
    status = Column(String, default="completed")
    
    patient = relationship("Patient", back_populates="consultations")
    doctor = relationship("Doctor", back_populates="consultations")

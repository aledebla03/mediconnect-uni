from datetime import datetime
from pydantic import BaseModel


# ── User Schemas ──


class UserCreate(BaseModel):
    """Schema for creating a new user."""

    first_name: str
    last_name: str
    email: str
    role: str  # 'Medico' or 'Paziente'

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "first_name": "Mario",
                    "last_name": "Rossi",
                    "email": "mario.rossi@example.com",
                    "role": "Paziente",
                }
            ]
        }
    }


class UserResponse(BaseModel):
    """Response schema with user data."""

    id: int
    first_name: str
    last_name: str
    email: str
    role: str

    model_config = {"from_attributes": True}


# ── Doctor/Patient Info (for dropdowns and nested responses) ──


class DoctorInfo(BaseModel):
    """Minimal doctor info for dropdowns and nested responses."""

    id: int
    first_name: str
    last_name: str

    model_config = {"from_attributes": True}


class PatientInfo(BaseModel):
    """Minimal patient info for nested responses."""

    id: int
    first_name: str
    last_name: str

    model_config = {"from_attributes": True}


# ── Appointment Schemas ──


class AppointmentCreate(BaseModel):
    """Schema for creating a new appointment."""

    patient_id: int
    doctor_id: int
    date_time: datetime
    status: str = "Programmato"

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "patient_id": 1,
                    "doctor_id": 2,
                    "date_time": "2026-03-15T10:00:00",
                    "status": "Programmato",
                }
            ]
        }
    }


class AppointmentResponse(BaseModel):
    """Response schema with appointment data."""

    id: int
    patient_id: int
    doctor_id: int
    date_time: datetime
    status: str
    doctor: DoctorInfo | None = None
    patient: PatientInfo | None = None

    model_config = {"from_attributes": True}


# ── Nested Appointment Info (for medical reports) ──


class AppointmentInfo(BaseModel):
    """Minimal appointment info for medical report responses."""

    id: int
    date_time: datetime
    doctor: DoctorInfo | None = None

    model_config = {"from_attributes": True}


# ── Medical Report Schemas ──


class MedicalReportCreate(BaseModel):
    """Schema for creating a new medical report."""

    appointment_id: int
    clinical_notes: str
    pdf_link: str | None = None

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "appointment_id": 1,
                    "clinical_notes": "Paziente in buone condizioni. Valori ematici nella norma.",
                    "pdf_link": "/reports/referto_001.pdf",
                }
            ]
        }
    }


class MedicalReportResponse(BaseModel):
    """Response schema with medical report data."""

    id: int
    appointment_id: int
    clinical_notes: str
    pdf_link: str | None
    appointment: AppointmentInfo | None = None

    model_config = {"from_attributes": True}

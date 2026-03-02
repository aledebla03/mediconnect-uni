from fastapi import FastAPI, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import engine, get_db, Base
from schemas import (
    UserCreate,
    UserResponse,
    DoctorInfo,
    AppointmentCreate,
    AppointmentResponse,
    MedicalReportCreate,
    MedicalReportResponse,
)
from services import UserService, AppointmentService, MedicalReportService

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MediConnect API",
    description=(
        "API per la gestione del follow-up oncologico.\n\n"
        "## Funzionalità principali\n"
        "- **Utenti**: registrazione e gestione di medici e pazienti\n"
        "- **Appuntamenti**: prenotazione, visualizzazione e cancellazione\n"
        "- **Referti medici**: caricamento e consultazione referti\n"
    ),
    version="1.0.0",
    openapi_tags=[
        {"name": "Utenti", "description": "Gestione utenti (medici e pazienti)"},
        {"name": "Appuntamenti", "description": "Prenotazione e gestione appuntamenti"},
        {"name": "Referti Medici", "description": "Caricamento e consultazione referti"},
    ],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── User Routes ──


@app.post("/users/", response_model=UserResponse, tags=["Utenti"])
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    """Crea un nuovo utente (Medico o Paziente)."""
    return UserService(db).create(user)


@app.get("/users/", response_model=list[UserResponse], tags=["Utenti"])
def list_users(db: Session = Depends(get_db)):
    """Restituisce la lista di tutti gli utenti registrati."""
    return UserService(db).get_all()


@app.get("/users/doctors/", response_model=list[DoctorInfo], tags=["Utenti"])
def list_doctors(db: Session = Depends(get_db)):
    """Restituisce la lista di tutti i medici (per il dropdown di prenotazione)."""
    return UserService(db).get_doctors()


@app.get("/users/{user_id}", response_model=UserResponse, tags=["Utenti"])
def get_user(user_id: int, db: Session = Depends(get_db)):
    """Restituisce i dati di un utente tramite ID."""
    return UserService(db).get_by_id(user_id)


# ── Appointment Routes ──


@app.get("/appointments/patient/{patient_id}", response_model=list[AppointmentResponse], tags=["Appuntamenti"])
def get_patient_appointments(patient_id: int, db: Session = Depends(get_db)):
    """Restituisce tutti gli appuntamenti di un paziente."""
    return AppointmentService(db).get_by_patient(patient_id)


@app.get("/appointments/doctor/{doctor_id}", response_model=list[AppointmentResponse], tags=["Appuntamenti"])
def get_doctor_appointments(doctor_id: int, db: Session = Depends(get_db)):
    """Restituisce tutti gli appuntamenti di un medico."""
    return AppointmentService(db).get_by_doctor(doctor_id)


@app.post("/appointments/", response_model=AppointmentResponse, tags=["Appuntamenti"])
def create_appointment(appointment: AppointmentCreate, db: Session = Depends(get_db)):
    """Prenota un nuovo appuntamento."""
    return AppointmentService(db).create(appointment)


@app.delete("/appointments/{appointment_id}", status_code=204, tags=["Appuntamenti"])
def cancel_appointment(appointment_id: int, db: Session = Depends(get_db)):
    """Cancella un appuntamento programmato."""
    AppointmentService(db).cancel(appointment_id)
    return Response(status_code=204)


# ── Medical Report Routes ──


@app.post("/medical-reports/", response_model=MedicalReportResponse, tags=["Referti Medici"])
def create_medical_report(report: MedicalReportCreate, db: Session = Depends(get_db)):
    """Carica un referto medico e aggiorna lo stato dell'appuntamento a 'Completato'."""
    return MedicalReportService(db).create(report)


@app.get("/medical-reports/appointment/{appointment_id}", response_model=MedicalReportResponse, tags=["Referti Medici"])
def get_report_by_appointment(appointment_id: int, db: Session = Depends(get_db)):
    """Restituisce il referto medico di uno specifico appuntamento."""
    return MedicalReportService(db).get_by_appointment(appointment_id)


@app.get("/medical-reports/patient/{patient_id}", response_model=list[MedicalReportResponse], tags=["Referti Medici"])
def get_patient_reports(patient_id: int, db: Session = Depends(get_db)):
    """Restituisce tutti i referti medici di un paziente."""
    return MedicalReportService(db).get_by_patient(patient_id)

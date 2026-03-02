from datetime import datetime

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from models import User, Appointment, MedicalReport
from schemas import UserCreate, AppointmentCreate, MedicalReportCreate


class UserService:
    """Handles business logic for user operations."""

    def __init__(self, db: Session):
        self.db = db

    def create(self, data: UserCreate) -> User:
        """Creates a new user (Doctor or Patient)."""
        if data.role not in ("Medico", "Paziente"):
            raise HTTPException(status_code=400, detail="Il ruolo deve essere 'Medico' o 'Paziente'")

        if self.db.query(User).filter(User.email == data.email).first():
            raise HTTPException(status_code=400, detail="Email già registrata")

        new_user = User(**data.model_dump())
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)
        return new_user

    def get_doctors(self) -> list[User]:
        """Returns the list of all doctors."""
        return self.db.query(User).filter(User.role == "Medico").all()

    def get_all(self) -> list[User]:
        """Returns the list of all users."""
        return self.db.query(User).all()

    def get_by_id(self, user_id: int) -> User:
        """Returns a user by ID, or raises 404."""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Utente non trovato")
        return user


class AppointmentService:
    """Handles business logic for appointment operations."""

    def __init__(self, db: Session):
        self.db = db

    def create(self, data: AppointmentCreate) -> Appointment:
        """Books a new appointment with full validation."""
        dt = data.date_time

        if dt <= datetime.now():
            raise HTTPException(400, detail="La data e l'ora devono essere nel futuro")

        if dt.weekday() >= 5:
            raise HTTPException(400, detail="Le prenotazioni sono disponibili solo dal lunedì al venerdì")

        if dt.hour < 9 or dt.hour > 16 or (dt.hour == 16 and dt.minute > 30):
            raise HTTPException(400, detail="L'orario deve essere compreso tra le 09:00 e le 16:30")

        if dt.minute not in (0, 30):
            raise HTTPException(400, detail="I minuti devono essere 00 o 30")

        existing = self.db.query(Appointment).filter(
            Appointment.doctor_id == data.doctor_id,
            Appointment.date_time == dt,
        ).first()
        if existing:
            raise HTTPException(400, detail="Questo slot è già occupato per il medico selezionato")

        patient = self.db.query(User).filter(User.id == data.patient_id).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Paziente non trovato")

        doctor = self.db.query(User).filter(User.id == data.doctor_id).first()
        if not doctor:
            raise HTTPException(status_code=404, detail="Medico non trovato")

        new_appointment = Appointment(**data.model_dump())
        self.db.add(new_appointment)
        self.db.commit()
        self.db.refresh(new_appointment)
        return new_appointment

    def get_by_patient(self, patient_id: int) -> list[Appointment]:
        """Returns all appointments for a given patient."""
        patient = self.db.query(User).filter(User.id == patient_id).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Paziente non trovato")

        return (
            self.db.query(Appointment)
            .options(joinedload(Appointment.doctor))
            .filter(Appointment.patient_id == patient_id)
            .all()
        )

    def get_by_doctor(self, doctor_id: int) -> list[Appointment]:
        """Returns all appointments for a given doctor."""
        doctor = self.db.query(User).filter(User.id == doctor_id).first()
        if not doctor:
            raise HTTPException(status_code=404, detail="Medico non trovato")

        return (
            self.db.query(Appointment)
            .options(joinedload(Appointment.patient))
            .filter(Appointment.doctor_id == doctor_id)
            .all()
        )

    def cancel(self, appointment_id: int) -> None:
        """Cancels an appointment only if its status is still 'Programmato'."""
        appointment = self.db.query(Appointment).filter(Appointment.id == appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404, detail="Appuntamento non trovato")
        if appointment.status != "Programmato":
            raise HTTPException(status_code=400, detail="Solo gli appuntamenti programmati possono essere cancellati")
        self.db.delete(appointment)
        self.db.commit()


class MedicalReportService:
    """Handles business logic for medical report operations."""

    def __init__(self, db: Session):
        self.db = db

    def create(self, data: MedicalReportCreate) -> MedicalReport:
        """Creates a medical report and updates the appointment status to 'Completato'."""
        appointment = self.db.query(Appointment).filter(Appointment.id == data.appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404, detail="Appuntamento non trovato")

        if self.db.query(MedicalReport).filter(MedicalReport.appointment_id == data.appointment_id).first():
            raise HTTPException(status_code=400, detail="Esiste già un referto per questo appuntamento")

        new_report = MedicalReport(**data.model_dump())
        self.db.add(new_report)
        appointment.status = "Completato"
        self.db.commit()
        self.db.refresh(new_report)
        return new_report

    def get_by_appointment(self, appointment_id: int) -> MedicalReport:
        """Returns the medical report for a given appointment, or raises 404."""
        report = (
            self.db.query(MedicalReport)
            .options(joinedload(MedicalReport.appointment).joinedload(Appointment.doctor))
            .filter(MedicalReport.appointment_id == appointment_id)
            .first()
        )
        if not report:
            raise HTTPException(status_code=404, detail="Referto non trovato per questo appuntamento")
        return report

    def get_by_patient(self, patient_id: int) -> list[MedicalReport]:
        """Returns all medical reports for a patient through their appointments."""
        patient = self.db.query(User).filter(User.id == patient_id).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Paziente non trovato")

        return (
            self.db.query(MedicalReport)
            .join(Appointment)
            .options(joinedload(MedicalReport.appointment).joinedload(Appointment.doctor))
            .filter(Appointment.patient_id == patient_id)
            .all()
        )

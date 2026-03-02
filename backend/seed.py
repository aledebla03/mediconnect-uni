from datetime import datetime, timedelta
from database import SessionLocal, engine, Base
from models import User, Appointment, MedicalReport

Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    if db.query(User).first():
        print("Il database contiene già dei dati. Seed annullato.")
    else:
        patient = User(id=1, first_name="Mario", last_name="Rossi", email="mario.rossi@email.it", role="Paziente")
        doctor1 = User(id=2, first_name="Laura", last_name="Bianchi", email="laura.bianchi@email.it", role="Medico")
        doctor2 = User(id=3, first_name="Marco", last_name="Verdi", email="marco.verdi@email.it", role="Medico")
        doctor3 = User(id=4, first_name="Anna", last_name="Neri", email="anna.neri@email.it", role="Medico")
        db.add_all([patient, doctor1, doctor2, doctor3])
        db.flush()

        apt1 = Appointment(
            patient_id=1, doctor_id=2,
            date_time=datetime.now() + timedelta(days=7),
            status="Programmato",
        )
        apt2 = Appointment(
            patient_id=1, doctor_id=2,
            date_time=datetime.now() - timedelta(days=14),
            status="Completato",
        )
        apt3 = Appointment(
            patient_id=1, doctor_id=3,
            date_time=datetime.now() + timedelta(days=3),
            status="Programmato",
        )
        apt4 = Appointment(
            patient_id=1, doctor_id=4,
            date_time=datetime.now() + timedelta(days=12),
            status="Programmato",
        )
        db.add_all([apt1, apt2, apt3, apt4])
        db.flush()

        report = MedicalReport(
            appointment_id=apt2.id,
            clinical_notes="Esami nella norma. Prossimo controllo tra 6 mesi.",
            pdf_link="reports/rossi_mario_controllo.pdf",
        )
        db.add(report)

        db.commit()
        print("Database popolato con successo!")
        print("  - Paziente: Mario Rossi (ID: 1)")
        print("  - Medico: Laura Bianchi (ID: 2)")
        print("  - Medico: Marco Verdi (ID: 3)")
        print("  - Medico: Anna Neri (ID: 4)")
        print("  - 4 appuntamenti + 1 referto creati")
finally:
    db.close()

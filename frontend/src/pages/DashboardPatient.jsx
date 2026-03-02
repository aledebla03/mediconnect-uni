import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import DatePicker, { registerLocale } from "react-datepicker";
import { it } from "date-fns/locale";
import Calendar from "react-calendar";
import api from "../api";

registerLocale("it", it);

export default function DashboardPatient() {
  const navigate = useNavigate();
  const patientId = sessionStorage.getItem("userId");

  const [appointments, setAppointments] = useState([]);
  const [medicalReports, setMedicalReports] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [doctorId, setDoctorId] = useState("");
  const [dateTime, setDateTime] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState({ text: "", type: "" });

  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    if (!patientId) navigate("/login", { replace: true });
  }, [patientId, navigate]);

  useEffect(() => {
    if (!formMessage.text) return;
    const timer = setTimeout(
      () => setFormMessage({ text: "", type: "" }),
      5000,
    );
    return () => clearTimeout(timer);
  }, [formMessage.text]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resApt, resRep, resDoc, resUser] = await Promise.all([
        api.get(`/appointments/patient/${patientId}`),
        api.get(`/medical-reports/patient/${patientId}`),
        api.get("/users/doctors/"),
        api.get(`/users/${patientId}`),
      ]);
      setAppointments(resApt.data);
      setMedicalReports(resRep.data);
      setDoctors(resDoc.data);
      setUser(resUser.data);
    } catch {
      setError(
        "Impossibile caricare i dati. Verifica che il backend sia attivo.",
      );
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) loadData();
  }, [patientId, loadData]);

  const appointmentMap = useMemo(() => {
    const m = {};
    appointments.forEach((apt) => {
      const d = new Date(apt.date_time);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      if (!m[key]) m[key] = [];
      m[key].push(apt);
    });
    return m;
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    if (!selectedDay) {
      const now = new Date();
      return appointments.filter((apt) => new Date(apt.date_time) >= now);
    }
    const key = `${selectedDay.getFullYear()}-${selectedDay.getMonth() + 1}-${selectedDay.getDate()}`;
    return appointmentMap[key] || [];
  }, [selectedDay, appointments, appointmentMap]);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!dateTime) return;
    setSubmitting(true);
    setFormMessage({ text: "", type: "" });
    try {
      await api.post("/appointments/", {
        patient_id: Number(patientId),
        doctor_id: Number(doctorId),
        date_time: `${dateTime.getFullYear()}-${String(dateTime.getMonth() + 1).padStart(2, "0")}-${String(dateTime.getDate()).padStart(2, "0")}T${String(dateTime.getHours()).padStart(2, "0")}:${String(dateTime.getMinutes()).padStart(2, "0")}:00`,
        status: "Programmato",
      });
      setFormMessage({
        text: "Visita prenotata con successo!",
        type: "success",
      });
      setDoctorId("");
      setDateTime(null);
      loadData();
    } catch (err) {
      const detail = err.response?.data?.detail || "Errore nella prenotazione.";
      setFormMessage({ text: detail, type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAppointment = async (aptId) => {
    if (!window.confirm("Sei sicuro di voler annullare questo appuntamento?"))
      return;
    try {
      await api.delete(`/appointments/${aptId}`);
      loadData();
    } catch (err) {
      const detail =
        err.response?.data?.detail || "Errore nella cancellazione.";
      alert(detail);
    }
  };

  const isWeekday = (date) => {
    const day = date.getDay();
    return day !== 0 && day !== 6;
  };

  const filterTime = (time) => {
    const h = time.getHours();
    const m = time.getMinutes();
    if (h < 9 || h > 16 || (h === 16 && m > 30)) return false;
    if (dateTime && dateTime.toDateString() === new Date().toDateString()) {
      return time > new Date();
    }
    return true;
  };

  const tileClassName = ({ date, view }) => {
    if (view !== "month") return null;
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    if (appointmentMap[key]?.length > 0) {
      return "react-calendar__tile--has-appointment";
    }
    return null;
  };

  const formatDateTime = (iso, timeOnly = false) => {
    const d = new Date(iso);
    if (timeOnly)
      return d.toLocaleTimeString("it-IT", {
        hour: "2-digit",
        minute: "2-digit",
      });
    return d.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const downloadPdf = (report) => {
    const link = report.pdf_link || `referto_${report.id}.pdf`;
    alert(`Download simulato: ${link}`);
  };

  const logout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  if (!patientId) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
              <svg
                className="w-5 h-5 text-teal-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">MediConnect</h1>
              <p className="text-xs text-gray-500">
                {user
                  ? `${user.first_name} ${user.last_name}`
                  : "Dashboard Paziente"}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-red-600 border border-gray-300 hover:border-red-300 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Esci
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {loading && (
          <div className="text-center py-12">
            <svg
              className="animate-spin h-8 w-8 text-teal-600 mx-auto"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <p className="text-gray-500 text-sm mt-3">
              Caricamento dati in corso...
            </p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="bg-white rounded-xl shadow-sm p-6 lg:col-span-1">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-teal-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Prenota Nuova Visita
                </h2>
                <form onSubmit={handleBooking} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Medico
                    </label>
                    <select
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-white cursor-pointer"
                    >
                      <option value="">Seleziona un medico...</option>
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          Dr. {d.first_name} {d.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Data e Ora
                    </label>
                    <DatePicker
                      selected={dateTime}
                      onChange={(date) => setDateTime(date)}
                      showTimeSelect
                      timeIntervals={30}
                      filterTime={filterTime}
                      filterDate={isWeekday}
                      minDate={new Date()}
                      dateFormat="dd/MM/yyyy HH:mm"
                      timeFormat="HH:mm"
                      locale="it"
                      placeholderText="Seleziona data e ora..."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-semibold px-6 py-2 rounded-lg transition-colors cursor-pointer"
                  >
                    {submitting ? "Invio..." : "Prenota"}
                  </button>
                </form>
                {formMessage.text && (
                  <div
                    className={`mt-3 text-sm px-4 py-2 rounded-lg ${
                      formMessage.type === "success"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {formMessage.text}
                  </div>
                )}
              </section>

              <section className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <svg
                    className="w-5 h-5 text-teal-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  I Tuoi Appuntamenti
                </h2>

                <Calendar
                  locale="it"
                  tileClassName={tileClassName}
                  onClickDay={(date) =>
                    setSelectedDay(
                      selectedDay &&
                        date.toDateString() === selectedDay.toDateString()
                        ? null
                        : date,
                    )
                  }
                  value={selectedDay}
                />

                <div className="mt-4">
                  {selectedDay && (
                    <p className="text-sm text-gray-500 mb-2">
                      Appuntamenti del{" "}
                      {selectedDay.toLocaleDateString("it-IT", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  )}

                  {filteredAppointments.length === 0 ? (
                    <p className="text-gray-400 text-sm">
                      {selectedDay
                        ? "Nessun appuntamento in questo giorno."
                        : "Nessun appuntamento trovato."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="flex items-center justify-between border border-gray-100 rounded-lg p-3"
                        >
                          <div className="flex items-center gap-3">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                              {apt.doctor
                                ? `Dr. ${apt.doctor.last_name}`
                                : `Medico #${apt.doctor_id}`}
                            </span>
                            <span className="text-sm text-gray-700">
                              {formatDateTime(apt.date_time, !!selectedDay)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                apt.status === "Completato"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {apt.status}
                            </span>
                            {apt.status === "Programmato" && (
                              <button
                                onClick={() => handleCancelAppointment(apt.id)}
                                className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors cursor-pointer"
                              >
                                Annulla
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Storico Referti */}
            <section className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-teal-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Storico Referti
              </h2>
              {medicalReports.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  Nessun referto disponibile.
                </p>
              ) : (
                <div className="space-y-3">
                  {medicalReports.map((report) => (
                    <div
                      key={report.id}
                      className="flex items-center justify-between border border-gray-100 rounded-lg p-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {report.appointment
                            ? `Visita del ${new Date(report.appointment.date_time).toLocaleDateString("it-IT", { day: "2-digit", month: "long", year: "numeric" })}`
                            : `Referto #${report.id}`}
                          {report.appointment?.doctor && (
                            <span className="text-gray-500">
                              {" "}
                              — Dr. {report.appointment.doctor.first_name}{" "}
                              {report.appointment.doctor.last_name}
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {report.clinical_notes}
                        </p>
                      </div>
                      <button
                        onClick={() => downloadPdf(report)}
                        className="flex items-center gap-1.5 text-sm text-teal-600 hover:text-teal-800 font-medium transition-colors cursor-pointer shrink-0"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        Scarica PDF
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

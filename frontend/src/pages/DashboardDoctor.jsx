import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Calendar from "react-calendar";
import api from "../api";
import ModalMedicalReport from "../components/ModalMedicalReport";

export default function DashboardDoctor() {
  const navigate = useNavigate();
  const doctorId = sessionStorage.getItem("userId");

  const [appointments, setAppointments] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [viewingReport, setViewingReport] = useState(null);
  const [selectedDay, setSelectedDay] = useState(new Date());

  useEffect(() => {
    if (!doctorId) navigate("/login", { replace: true });
  }, [doctorId, navigate]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resApt, resUser] = await Promise.all([
        api.get(`/appointments/doctor/${doctorId}`),
        api.get(`/users/${doctorId}`),
      ]);
      setAppointments(resApt.data);
      setUser(resUser.data);
    } catch {
      setError(
        "Impossibile caricare gli appuntamenti. Verifica che il backend sia attivo.",
      );
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    if (doctorId) loadData();
  }, [doctorId, loadData]);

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
    if (!selectedDay) return appointments;
    const key = `${selectedDay.getFullYear()}-${selectedDay.getMonth() + 1}-${selectedDay.getDate()}`;
    return appointmentMap[key] || [];
  }, [selectedDay, appointments, appointmentMap]);

  const tileClassName = ({ date, view }) => {
    if (view !== "month") return null;
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    if (appointmentMap[key]?.length > 0) {
      return "react-calendar__tile--has-appointment";
    }
    return null;
  };

  const handleViewReport = async (appointmentId) => {
    try {
      const res = await api.get(
        `/medical-reports/appointment/${appointmentId}`,
      );
      setViewingReport(res.data);
    } catch {
      alert("Impossibile caricare il referto.");
    }
  };

  const handleReportSaved = () => {
    setSelectedAppointment(null);
    loadData();
  };

  const logout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  const formatDate = (iso) => {
    return new Date(iso).toLocaleString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!doctorId) return null;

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
                  d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">MediConnect</h1>
              <p className="text-xs text-gray-500">
                {user
                  ? `Dr. ${user.first_name} ${user.last_name}`
                  : "Dashboard Medico"}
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

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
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
              Caricamento appuntamenti...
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
            {/* Sezione Calendario */}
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
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                Calendario Appuntamenti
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

              <div className="mt-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {selectedDay
                    ? `Appuntamenti del ${selectedDay.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`
                    : "Tutti gli appuntamenti"}
                </p>
                {selectedDay && (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-sm text-teal-600 hover:text-teal-800 font-medium transition-colors cursor-pointer"
                  >
                    Mostra tutti
                  </button>
                )}
              </div>
            </section>

            {/* Sezione Tabella Appuntamenti */}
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
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                Appuntamenti dei Pazienti
              </h2>

              {filteredAppointments.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  {selectedDay
                    ? "Nessun appuntamento per questo giorno."
                    : "Nessun appuntamento assegnato."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-gray-500">
                        <th className="pb-2 font-medium">Paziente</th>
                        <th className="pb-2 font-medium">Data e Ora</th>
                        <th className="pb-2 font-medium">Stato</th>
                        <th className="pb-2 font-medium">Azioni</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAppointments.map((apt) => (
                        <tr key={apt.id} className="border-b border-gray-100">
                          <td className="py-3 text-gray-700">
                            {apt.patient
                              ? `${apt.patient.first_name} ${apt.patient.last_name}`
                              : `Paziente #${apt.patient_id}`}
                          </td>
                          <td className="py-3 text-gray-700">
                            {formatDate(apt.date_time)}
                          </td>
                          <td className="py-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                apt.status === "Completato"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {apt.status}
                            </span>
                          </td>
                          <td className="py-3">
                            {apt.status === "Programmato" ? (
                              <button
                                onClick={() => setSelectedAppointment(apt.id)}
                                className="text-sm text-teal-600 hover:text-teal-800 font-medium transition-colors cursor-pointer"
                              >
                                Carica Referto
                              </button>
                            ) : (
                              <button
                                onClick={() => handleViewReport(apt.id)}
                                className="text-sm text-teal-600 hover:text-teal-800 font-medium transition-colors cursor-pointer"
                              >
                                Visualizza Referto
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {selectedAppointment && (
        <ModalMedicalReport
          appointmentId={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onSaved={handleReportSaved}
        />
      )}

      {viewingReport && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          onClick={() => setViewingReport(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Referto — Appuntamento #{viewingReport.appointment_id}
              </h3>
              <button
                onClick={() => setViewingReport(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">
                  Note Cliniche
                </p>
                <p className="text-sm text-gray-800 bg-gray-50 rounded-lg p-3">
                  {viewingReport.clinical_notes}
                </p>
              </div>
              {viewingReport.pdf_link && (
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">
                    Link PDF
                  </p>
                  <p className="text-sm text-teal-600 bg-gray-50 rounded-lg p-3">
                    {viewingReport.pdf_link}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end pt-4">
              <button
                onClick={() => setViewingReport(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium transition-colors cursor-pointer"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

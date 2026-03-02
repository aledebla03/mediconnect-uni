import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import DashboardPatient from "./pages/DashboardPatient";
import DashboardDoctor from "./pages/DashboardDoctor";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/patient" element={<DashboardPatient />} />
      <Route path="/doctor" element={<DashboardDoctor />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;

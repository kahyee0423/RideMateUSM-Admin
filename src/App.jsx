import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import UserManagement from "./pages/UserManagement";
import DriverApplication from "./pages/DriverApplication";
import RideTicket from "./pages/RideTicket";
import Finance from "./pages/Finance";
import Support from "./pages/Support";
import MembershipRenewal from "./pages/MembershipRenewal";
import Login from "./pages/Login";
import Blocklist from "./pages/Blocklist";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  if (!isAdmin) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="driver-applications" element={<DriverApplication />} />
          <Route path="ride-tickets" element={<RideTicket />} />
          <Route path="finance" element={<Finance />} />
          <Route path="membership-renewals" element={<MembershipRenewal />} />
          <Route path="support" element={<Support />} />
          <Route path="blocklist" element={<Blocklist />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;

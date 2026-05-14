import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import FreelancerDashboard from "./pages/FreelancerDashboard.jsx";
import ClientDashboard from "./pages/ClientDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import TimeTracker from "./pages/TimeTracker.jsx";
import Invoices from "./pages/Invoices.jsx";
import InvoiceForm from "./pages/InvoiceForm.jsx";
import InvoiceDetail from "./pages/InvoiceDetail.jsx";
import Projects from "./pages/Projects.jsx";
import Users from "./pages/Users.jsx";

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role === "freelancer") return <Navigate to="/freelancer" />;
  if (user.role === "client") return <Navigate to="/client" />;
  return <Navigate to="/admin" />;
}

export default function App() {
  const { loading } = useAuth();
  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading...</div>;
  }
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<HomeRedirect />} />

        <Route path="/freelancer" element={
          <ProtectedRoute roles={["freelancer"]}><FreelancerDashboard /></ProtectedRoute>
        } />
        <Route path="/time" element={
          <ProtectedRoute roles={["freelancer"]}><TimeTracker /></ProtectedRoute>
        } />
        <Route path="/projects" element={
          <ProtectedRoute roles={["freelancer", "admin"]}><Projects /></ProtectedRoute>
        } />

        <Route path="/client" element={
          <ProtectedRoute roles={["client"]}><ClientDashboard /></ProtectedRoute>
        } />

        <Route path="/admin" element={
          <ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="/users" element={
          <ProtectedRoute roles={["admin"]}><Users /></ProtectedRoute>
        } />

        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/new" element={
          <ProtectedRoute roles={["freelancer"]}><InvoiceForm /></ProtectedRoute>
        } />
        <Route path="/invoices/:id" element={<InvoiceDetail />} />
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

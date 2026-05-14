import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useState } from "react";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const links = [];
  if (user.role === "freelancer") {
    links.push({ to: "/freelancer", label: "Dashboard" });
    links.push({ to: "/time", label: "Time Tracker" });
    links.push({ to: "/projects", label: "Projects" });
    links.push({ to: "/invoices", label: "Invoices" });
  } else if (user.role === "client") {
    links.push({ to: "/client", label: "Dashboard" });
    links.push({ to: "/invoices", label: "My Invoices" });
  } else {
    links.push({ to: "/admin", label: "Dashboard" });
    links.push({ to: "/users", label: "Users" });
    links.push({ to: "/projects", label: "Projects" });
    links.push({ to: "/invoices", label: "All Invoices" });
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between bg-slate-800 text-white px-4 py-3">
        <div className="font-bold">Freelancer Tracker</div>
        <button onClick={() => setOpen(!open)} className="px-3 py-1 bg-slate-700 rounded">
          Menu
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${open ? "block" : "hidden"} md:block bg-slate-800 text-white md:w-60 md:min-h-screen p-4`}>
        <div className="hidden md:block mb-6">
          <div className="text-lg font-bold">Freelancer Tracker</div>
          <div className="text-xs text-slate-400 mt-1">{user.email}</div>
          <div className="text-xs text-slate-400">Role: {user.role}</div>
        </div>
        <nav className="flex flex-col gap-1">
          {links.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                "px-3 py-2 rounded text-sm " +
                (isActive ? "bg-slate-600" : "hover:bg-slate-700")
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={handleLogout}
          className="mt-6 w-full bg-red-600 hover:bg-red-700 text-white text-sm py-2 rounded"
        >
          Log out
        </button>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}

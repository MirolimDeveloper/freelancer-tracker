import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext.jsx";

export default function FreelancerDashboard() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    Promise.all([api.getTimeEntries(), api.getInvoices(), api.getProjects()])
      .then(([e, i, p]) => {
        setEntries(e);
        setInvoices(i);
        setProjects(p);
      });
  }, []);

  const totalMinutes = entries.reduce((s, e) => s + e.minutes, 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const unpaid = invoices.filter(i => i.status !== "paid").reduce((s, i) => s + i.total, 0);
  const paid = invoices.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Welcome, {user.name}</h1>
      <p className="text-gray-500 mb-6 text-sm">Here is your freelance work summary</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card title="Tracked Hours" value={totalHours + "h"} color="bg-blue-50 text-blue-800" />
        <Card title="Active Projects" value={projects.filter(p => p.status === "active").length} color="bg-green-50 text-green-800" />
        <Card title="Unpaid" value={"$" + unpaid.toFixed(2)} color="bg-amber-50 text-amber-800" />
        <Card title="Earned" value={"$" + paid.toFixed(2)} color="bg-purple-50 text-purple-800" />
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Recent time entries</h2>
          <Link to="/time" className="text-blue-600 text-sm hover:underline">Go to tracker →</Link>
        </div>
        {entries.length === 0 ? (
          <p className="text-gray-500 text-sm">No entries yet.</p>
        ) : (
          <ul className="divide-y">
            {entries.slice(-5).reverse().map(e => (
              <li key={e.id} className="py-2 text-sm flex justify-between">
                <span>{e.description || "No description"}</span>
                <span className="text-gray-500">{Math.round(e.minutes / 6) / 10}h · {e.date}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Recent invoices</h2>
          <Link to="/invoices/new" className="text-blue-600 text-sm hover:underline">+ New invoice</Link>
        </div>
        {invoices.length === 0 ? (
          <p className="text-gray-500 text-sm">No invoices yet.</p>
        ) : (
          <ul className="divide-y">
            {invoices.slice(-5).reverse().map(i => (
              <li key={i.id} className="py-2 text-sm flex justify-between">
                <Link to={`/invoices/${i.id}`} className="text-blue-700 hover:underline">{i.number}</Link>
                <span><span className="text-gray-500 mr-3">{i.status}</span>${i.total.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Card({ title, value, color }) {
  return (
    <div className={`rounded-lg p-4 ${color}`}>
      <div className="text-xs uppercase tracking-wide opacity-80">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

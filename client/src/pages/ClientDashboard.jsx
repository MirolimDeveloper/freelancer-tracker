import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext.jsx";

export default function ClientDashboard() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    api.getInvoices().then(setInvoices);
  }, []);

  const unpaid = invoices.filter(i => i.status !== "paid");
  const paid = invoices.filter(i => i.status === "paid");
  const totalDue = unpaid.reduce((s, i) => s + i.total, 0);
  const totalSpent = paid.reduce((s, i) => s + i.total, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Hello, {user.name}</h1>
      <p className="text-gray-500 mb-6 text-sm">Your invoices and balance summary</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card title="Outstanding balance" value={"$" + totalDue.toFixed(2)} color="bg-amber-50 text-amber-800" />
        <Card title="Total paid" value={"$" + totalSpent.toFixed(2)} color="bg-green-50 text-green-800" />
        <Card title="Total invoices" value={invoices.length} color="bg-blue-50 text-blue-800" />
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-semibold mb-3">Invoices to pay</h2>
        {unpaid.length === 0 ? (
          <p className="text-gray-500 text-sm">All caught up! No unpaid invoices.</p>
        ) : (
          <ul className="divide-y">
            {unpaid.map(i => (
              <li key={i.id} className="py-3 text-sm flex justify-between items-center">
                <div>
                  <Link to={`/invoices/${i.id}`} className="text-blue-700 hover:underline font-medium">{i.number}</Link>
                  <div className="text-xs text-gray-500">Due: {i.dueDate || "—"}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">${i.total.toFixed(2)}</div>
                  <div className="text-xs text-gray-500">{i.status}</div>
                </div>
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

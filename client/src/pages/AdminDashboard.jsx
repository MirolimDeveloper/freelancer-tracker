import { useEffect, useState } from "react";
import { api } from "../api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#0ea5e9", "#f59e0b", "#10b981", "#ef4444"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    api.getStats().then(setStats);
    api.getInvoices().then(setInvoices);
  }, []);

  if (!stats) return <div>Loading...</div>;

  // Считаем счета по статусам — для диаграммы.
  const byStatus = ["draft", "sent", "paid"].map(st => ({
    name: st,
    value: invoices.filter(i => i.status === st).length,
  }));

  // Группируем выручку по месяцам.
  const revenueByMonth = {};
  invoices.filter(i => i.status === "paid").forEach(i => {
    const month = (i.paidAt || i.createdAt).slice(0, 7);
    revenueByMonth[month] = (revenueByMonth[month] || 0) + i.total;
  });
  const monthData = Object.keys(revenueByMonth).sort().map(m => ({
    month: m,
    revenue: revenueByMonth[m],
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Admin Dashboard</h1>
      <p className="text-gray-500 mb-6 text-sm">Platform overview</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat title="Users" value={stats.users} />
        <Stat title="Freelancers" value={stats.freelancers} />
        <Stat title="Clients" value={stats.clients} />
        <Stat title="Projects" value={stats.projects} />
        <Stat title="Invoices" value={stats.invoices} />
        <Stat title="Pending" value={stats.pendingInvoices} />
        <Stat title="Hours logged" value={stats.totalHours + "h"} />
        <Stat title="Revenue" value={"$" + stats.totalRevenue.toFixed(2)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-3">Revenue by month</h2>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={monthData}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-3">Invoices by status</h2>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {byStatus.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ title, value }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="text-xs uppercase tracking-wide text-gray-500">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

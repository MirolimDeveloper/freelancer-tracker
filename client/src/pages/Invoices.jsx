import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext.jsx";

const PAGE_SIZE = 5;

export default function Invoices() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.getInvoices().then(setInvoices);
  }, []);

  const filtered = useMemo(() => {
    let list = invoices;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(i => i.number.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") {
      list = list.filter(i => i.status === statusFilter);
    }
    if (sortBy === "date") {
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sortBy === "amount") {
      list = [...list].sort((a, b) => b.total - a.total);
    } else if (sortBy === "status") {
      list = [...list].sort((a, b) => a.status.localeCompare(b.status));
    }
    return list;
  }, [invoices, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <h1 className="text-2xl font-bold">Invoices</h1>
        {user.role === "freelancer" && (
          <Link to="/invoices/new" className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm self-start">
            + New invoice
          </Link>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-3 mb-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          placeholder="Search by number (e.g. INV-001)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border rounded px-3 py-2 text-sm md:col-span-2"
        />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded px-3 py-2 text-sm bg-white">
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="paid">Paid</option>
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="border rounded px-3 py-2 text-sm bg-white">
          <option value="date">Sort by date</option>
          <option value="amount">Sort by amount</option>
          <option value="status">Sort by status</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-2">Number</th>
              <th className="px-4 py-2">Created</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Total</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map(i => (
              <tr key={i.id} className="border-t">
                <td className="px-4 py-2 font-medium">{i.number}</td>
                <td className="px-4 py-2">{i.createdAt.slice(0, 10)}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={i.status} />
                </td>
                <td className="px-4 py-2 text-right">{i.currency} {i.total.toFixed(2)}</td>
                <td className="px-4 py-2 text-right">
                  <Link to={`/invoices/${i.id}`} className="text-blue-600 hover:underline text-xs">Open</Link>
                </td>
              </tr>
            ))}
            {pageItems.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">No invoices found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-3 text-sm">
        <div className="text-gray-500">Showing {pageItems.length} of {filtered.length}</div>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >Prev</button>
          <span className="px-2 py-1">{page} / {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >Next</button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const colors = {
    draft: "bg-gray-100 text-gray-700",
    sent: "bg-amber-100 text-amber-800",
    paid: "bg-green-100 text-green-800",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs ${colors[status] || "bg-gray-100"}`}>{status}</span>
  );
}

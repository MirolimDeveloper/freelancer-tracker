import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext.jsx";

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");

  function load() {
    api.getInvoice(id).then(setInvoice).catch(e => setError(e.message));
  }

  useEffect(() => { load(); }, [id]);

  async function pay() {
    await api.updateInvoice(id, { status: "paid" });
    load();
  }

  async function send() {
    await api.updateInvoice(id, { status: "sent" });
    load();
  }

  async function remove() {
    if (!confirm("Delete this invoice?")) return;
    await api.deleteInvoice(id);
    navigate("/invoices");
  }

  if (error) return <div className="text-red-600">{error}</div>;
  if (!invoice) return <div>Loading...</div>;

  return (
    <div>
      <Link to="/invoices" className="text-blue-600 text-sm hover:underline">← Back to invoices</Link>
      <div className="bg-white rounded-lg shadow p-4 md:p-6 mt-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-2">
          <div>
            <h1 className="text-2xl font-bold">{invoice.number}</h1>
            <p className="text-sm text-gray-500">Created {invoice.createdAt.slice(0, 10)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.role === "client" && invoice.status !== "paid" && (
              <button onClick={pay} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">
                Pay ({invoice.currency} {invoice.total.toFixed(2)})
              </button>
            )}
            {user.role === "freelancer" && invoice.status === "draft" && (
              <button onClick={send} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">
                Send to client
              </button>
            )}
            {(user.role === "freelancer" || user.role === "admin") && (
              <button onClick={remove} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm">
                Delete
              </button>
            )}
          </div>
        </div>

        <div className="text-sm text-gray-700 mb-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div><div className="text-xs uppercase text-gray-500">Status</div><div>{invoice.status}</div></div>
          <div><div className="text-xs uppercase text-gray-500">Due</div><div>{invoice.dueDate || "—"}</div></div>
          <div><div className="text-xs uppercase text-gray-500">Currency</div><div>{invoice.currency}</div></div>
          <div><div className="text-xs uppercase text-gray-500">Tax rate</div><div>{(invoice.taxRate * 100).toFixed(0)}%</div></div>
        </div>

        <table className="w-full text-sm mb-4">
          <thead className="bg-gray-50 text-left text-xs uppercase">
            <tr>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Rate</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it, i) => (
              <tr key={i} className="border-t">
                <td className="px-3 py-2">{it.description}</td>
                <td className="px-3 py-2 text-right">{it.quantity}</td>
                <td className="px-3 py-2 text-right">{it.rate.toFixed(2)}</td>
                <td className="px-3 py-2 text-right">{(it.quantity * it.rate).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="text-right text-sm space-y-1">
          <div>Subtotal: <strong>{invoice.currency} {invoice.subtotal.toFixed(2)}</strong></div>
          <div>Tax: <strong>{invoice.currency} {invoice.tax.toFixed(2)}</strong></div>
          <div className="text-lg">Total: <strong>{invoice.currency} {invoice.total.toFixed(2)}</strong></div>
        </div>
      </div>
    </div>
  );
}

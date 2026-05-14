import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate } from "react-router-dom";
import { api, getExchangeRate } from "../api";
import { calcInvoiceTotals } from "../utils/invoice.js";

const schema = yup.object({
  clientId: yup.string().required("Select a client"),
  projectId: yup.string(),
  currency: yup.string().required(),
  taxRate: yup.number().typeError("Number").min(0, "Min 0").max(1, "Use decimal e.g. 0.18").required(),
  dueDate: yup.string(),
  items: yup.array().of(
    yup.object({
      description: yup.string().required("Description required"),
      quantity: yup.number().typeError("Number").min(0.1, "Min 0.1").required(),
      rate: yup.number().typeError("Number").min(0, "Min 0").required(),
    })
  ).min(1, "Add at least one line item"),
});

export default function InvoiceForm() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [exchangeInfo, setExchangeInfo] = useState(null);

  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      currency: "USD",
      taxRate: 0.18,
      items: [{ description: "", quantity: 1, rate: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = watch("items");
  const taxRate = watch("taxRate");
  const currency = watch("currency");

  useEffect(() => {
    // Без отдельного endpoint списка клиентов — admin only, поэтому используем известных клиентов из проектов
    api.getProjects().then(setProjects);
    // Пытаемся получить клиентов через users (если admin), иначе формируем из проектов
    api.getUsers().catch(() => null).then(users => {
      if (users) setClients(users.filter(u => u.role === "client"));
    });
  }, []);

  useEffect(() => {
    if (currency && currency !== "USD") {
      getExchangeRate("USD", currency).then(rate => {
        setExchangeInfo({ rate, currency });
      });
    } else {
      setExchangeInfo(null);
    }
  }, [currency]);

  // Если у freelancer'a нет доступа к /users — берём клиентов из своих проектов
  useEffect(() => {
    if (clients.length === 0 && projects.length > 0) {
      // У нас нет имени клиента, только id — покажем id
      const clientIds = [...new Set(projects.map(p => p.clientId))];
      setClients(clientIds.map(id => ({ id, name: "Client " + id.slice(-4), role: "client" })));
    }
  }, [projects, clients.length]);

  const totals = calcInvoiceTotals(items || [], Number(taxRate) || 0);

  async function onSubmit(data) {
    await api.createInvoice(data);
    navigate("/invoices");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">New invoice</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow p-4 md:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-sm block mb-1">Client</label>
            <select {...register("clientId")} className="w-full border rounded px-3 py-2 text-sm bg-white">
              <option value="">Select client...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.clientId && <p className="text-red-600 text-xs mt-1">{errors.clientId.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Project (optional)</label>
            <select {...register("projectId")} className="w-full border rounded px-3 py-2 text-sm bg-white">
              <option value="">No project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm block mb-1">Currency</label>
            <select {...register("currency")} className="w-full border rounded px-3 py-2 text-sm bg-white">
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
              <option>TRY</option>
            </select>
            {exchangeInfo && (
              <p className="text-xs text-gray-500 mt-1">1 USD ≈ {exchangeInfo.rate.toFixed(4)} {exchangeInfo.currency}</p>
            )}
          </div>
          <div>
            <label className="text-sm block mb-1">Tax rate (e.g. 0.18 for 18%)</label>
            <input {...register("taxRate")} type="number" step="0.01" className="w-full border rounded px-3 py-2 text-sm" />
            {errors.taxRate && <p className="text-red-600 text-xs mt-1">{errors.taxRate.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Due date</label>
            <input {...register("dueDate")} type="date" className="w-full border rounded px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-sm">Line items</h2>
            <button
              type="button"
              onClick={() => append({ description: "", quantity: 1, rate: 0 })}
              className="text-blue-600 text-sm hover:underline"
            >+ Add line</button>
          </div>
          <div className="space-y-2">
            {fields.map((f, idx) => (
              <div key={f.id} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-12 md:col-span-6">
                  <input
                    {...register(`items.${idx}.description`)}
                    placeholder="Description"
                    className="w-full border rounded px-2 py-1.5 text-sm"
                  />
                  {errors.items?.[idx]?.description && (
                    <p className="text-red-600 text-xs mt-1">{errors.items[idx].description.message}</p>
                  )}
                </div>
                <div className="col-span-4 md:col-span-2">
                  <input
                    {...register(`items.${idx}.quantity`)}
                    type="number"
                    step="0.5"
                    placeholder="Qty"
                    className="w-full border rounded px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <input
                    {...register(`items.${idx}.rate`)}
                    type="number"
                    step="0.01"
                    placeholder="Rate"
                    className="w-full border rounded px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="col-span-4 md:col-span-2 text-right">
                  <div className="text-sm py-1.5">
                    {((items?.[idx]?.quantity || 0) * (items?.[idx]?.rate || 0)).toFixed(2)}
                  </div>
                </div>
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="col-span-12 md:col-span-12 text-red-600 text-xs hover:underline text-left"
                  >Remove line</button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t pt-3 text-right space-y-1 text-sm">
          <div>Subtotal: <strong>{currency} {totals.subtotal.toFixed(2)}</strong></div>
          <div>Tax ({(Number(taxRate) * 100).toFixed(0)}%): <strong>{currency} {totals.tax.toFixed(2)}</strong></div>
          <div className="text-lg">Total: <strong>{currency} {totals.total.toFixed(2)}</strong></div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-2 rounded disabled:opacity-50"
        >
          {isSubmitting ? "Creating..." : "Create invoice"}
        </button>
      </form>
    </div>
  );
}

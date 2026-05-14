import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { api } from "../api";
import { useAuth } from "../context/AuthContext.jsx";

const schema = yup.object({
  name: yup.string().required("Name required").min(2, "Too short"),
  clientId: yup.string().required("Pick a client"),
  description: yup.string().max(500, "Too long"),
});

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
  });

  function load() {
    api.getProjects().then(setProjects);
  }

  useEffect(() => {
    load();
    if (user.role === "admin") {
      api.getUsers().then(users => setClients(users.filter(u => u.role === "client")));
    } else {
      // Для фрилансера используем тестового клиента — в реальности был бы отдельный endpoint
      setClients([{ id: "u_client", name: "Acme Corp" }]);
    }
  }, [user.role]);

  async function onSubmit(data) {
    await api.createProject(data);
    reset();
    setShowForm(false);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Projects</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm"
        >
          {showForm ? "Cancel" : "+ New project"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow p-4 mb-4 space-y-3">
          <div>
            <label className="text-sm block mb-1">Project name</label>
            <input {...register("name")} className="w-full border rounded px-3 py-2 text-sm" />
            {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Client</label>
            <select {...register("clientId")} className="w-full border rounded px-3 py-2 text-sm bg-white">
              <option value="">Select...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.clientId && <p className="text-red-600 text-xs mt-1">{errors.clientId.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Description</label>
            <textarea {...register("description")} rows={3} className="w-full border rounded px-3 py-2 text-sm" />
          </div>
          <button type="submit" disabled={isSubmitting} className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm disabled:opacity-50">
            {isSubmitting ? "Saving..." : "Create"}
          </button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Description</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {projects.map(p => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-2 font-medium">{p.name}</td>
                <td className="px-4 py-2">{p.description || "—"}</td>
                <td className="px-4 py-2">{p.status}</td>
                <td className="px-4 py-2">{p.createdAt.slice(0, 10)}</td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-500">No projects yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

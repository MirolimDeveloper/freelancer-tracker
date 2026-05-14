import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { api } from "../api";

const schema = yup.object({
  projectId: yup.string().required("Pick a project"),
  description: yup.string().max(200, "Too long"),
  minutes: yup.number().typeError("Must be a number").min(1, "At least 1 minute").required("Required"),
  date: yup.string().required("Pick a date"),
});

export default function TimeTracker() {
  const [entries, setEntries] = useState([]);
  const [projects, setProjects] = useState([]);

  // Таймер
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef(null);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { date: new Date().toISOString().slice(0, 10) },
  });

  async function load() {
    const [e, p] = await Promise.all([api.getTimeEntries(), api.getProjects()]);
    setEntries(e);
    setProjects(p);
  }

  useEffect(() => { load(); }, []);

  function startTimer() {
    if (running) return;
    setRunning(true);
    intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
  }
  function stopTimer() {
    clearInterval(intervalRef.current);
    setRunning(false);
    const minutes = Math.max(1, Math.round(seconds / 60));
    setValue("minutes", minutes);
  }
  function resetTimer() {
    clearInterval(intervalRef.current);
    setRunning(false);
    setSeconds(0);
  }

  async function onSubmit(data) {
    await api.createTimeEntry(data);
    reset({ date: new Date().toISOString().slice(0, 10), minutes: "", projectId: data.projectId, description: "" });
    setSeconds(0);
    load();
  }

  async function remove(id) {
    if (!confirm("Delete this entry?")) return;
    await api.deleteTimeEntry(id);
    load();
  }

  const formatTime = (s) => {
    const h = String(Math.floor(s / 3600)).padStart(2, "0");
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return `${h}:${m}:${sec}`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Time Tracker</h1>

      {/* Live timer */}
      <div className="bg-white rounded-lg shadow p-6 mb-6 text-center">
        <div className="text-4xl font-mono mb-3">{formatTime(seconds)}</div>
        <div className="flex justify-center gap-2">
          {!running ? (
            <button onClick={startTimer} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">Start</button>
          ) : (
            <button onClick={stopTimer} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded">Stop</button>
          )}
          <button onClick={resetTimer} className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded">Reset</button>
        </div>
        {seconds > 0 && !running && (
          <p className="text-xs text-gray-500 mt-2">Stopped — value transferred to form below</p>
        )}
      </div>

      {/* Add entry form */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="font-semibold mb-3">Add time entry</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs block mb-1">Project</label>
            <select {...register("projectId")} className="w-full border rounded px-2 py-1.5 text-sm bg-white">
              <option value="">Select...</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {errors.projectId && <p className="text-red-600 text-xs mt-1">{errors.projectId.message}</p>}
          </div>
          <div>
            <label className="text-xs block mb-1">Description</label>
            <input {...register("description")} className="w-full border rounded px-2 py-1.5 text-sm" />
            {errors.description && <p className="text-red-600 text-xs mt-1">{errors.description.message}</p>}
          </div>
          <div>
            <label className="text-xs block mb-1">Minutes</label>
            <input {...register("minutes")} type="number" className="w-full border rounded px-2 py-1.5 text-sm" />
            {errors.minutes && <p className="text-red-600 text-xs mt-1">{errors.minutes.message}</p>}
          </div>
          <div>
            <label className="text-xs block mb-1">Date</label>
            <input {...register("date")} type="date" className="w-full border rounded px-2 py-1.5 text-sm" />
            {errors.date && <p className="text-red-600 text-xs mt-1">{errors.date.message}</p>}
          </div>
          <div className="md:col-span-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Add entry"}
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Project</th>
              <th className="px-4 py-2">Description</th>
              <th className="px-4 py-2 text-right">Hours</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {entries.slice().reverse().map(e => {
              const project = projects.find(p => p.id === e.projectId);
              return (
                <tr key={e.id} className="border-t">
                  <td className="px-4 py-2">{e.date}</td>
                  <td className="px-4 py-2">{project?.name || "—"}</td>
                  <td className="px-4 py-2">{e.description || "—"}</td>
                  <td className="px-4 py-2 text-right">{(e.minutes / 60).toFixed(2)}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => remove(e.id)} className="text-red-600 hover:underline text-xs">Delete</button>
                  </td>
                </tr>
              );
            })}
            {entries.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">No entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

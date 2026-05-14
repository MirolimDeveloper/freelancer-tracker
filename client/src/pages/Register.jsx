import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useState } from "react";

const schema = yup.object({
  name: yup.string().required("Name is required").min(2, "Too short"),
  email: yup.string().email("Invalid email").required("Email is required"),
  password: yup.string().min(6, "At least 6 characters").required("Password is required"),
  role: yup.string().oneOf(["freelancer", "client"], "Pick a role").required("Role is required"),
  hourlyRate: yup.number().when("role", {
    is: "freelancer",
    then: (s) => s.typeError("Must be a number").min(1, "Min 1").required("Required"),
    otherwise: (s) => s.notRequired(),
  }),
});

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { role: "freelancer" },
  });
  const role = watch("role");

  async function onSubmit(data) {
    setServerError("");
    try {
      await signUp(data);
      navigate("/");
    } catch (err) {
      setServerError(err.message);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow w-full max-w-md p-6">
        <h1 className="text-2xl font-bold mb-6">Create account</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <label className="text-sm block mb-1">Full name</label>
            <input {...register("name")} className="w-full border rounded px-3 py-2 text-sm" />
            {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Email</label>
            <input {...register("email")} type="email" className="w-full border rounded px-3 py-2 text-sm" />
            {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">Password</label>
            <input {...register("password")} type="password" className="w-full border rounded px-3 py-2 text-sm" />
            {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password.message}</p>}
          </div>
          <div>
            <label className="text-sm block mb-1">I am a...</label>
            <select {...register("role")} className="w-full border rounded px-3 py-2 text-sm bg-white">
              <option value="freelancer">Freelancer</option>
              <option value="client">Client</option>
            </select>
          </div>
          {role === "freelancer" && (
            <div>
              <label className="text-sm block mb-1">Hourly rate (USD)</label>
              <input
                {...register("hourlyRate")}
                type="number"
                defaultValue={30}
                className="w-full border rounded px-3 py-2 text-sm"
              />
              {errors.hourlyRate && <p className="text-red-600 text-xs mt-1">{errors.hourlyRate.message}</p>}
            </div>
          )}
          {serverError && <p className="text-red-600 text-sm">{serverError}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-slate-800 hover:bg-slate-900 text-white py-2 rounded disabled:opacity-50"
          >
            {isSubmitting ? "Creating..." : "Create account"}
          </button>
        </form>

        <p className="text-sm text-gray-600 mt-4 text-center">
          Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

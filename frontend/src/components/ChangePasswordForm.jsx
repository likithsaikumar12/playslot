import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { changePassword } from "../api/passwordApi";
import { useAuth } from "../context/AuthContext";

const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };

const fields = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" }
];

function validatePasswords(form) {
  const errors = {};
  const bytes = value => new TextEncoder().encode(value).length;
  if (!form.currentPassword.trim()) errors.currentPassword = "Enter your current password.";
  else if (bytes(form.currentPassword) > 72) errors.currentPassword = "Current password is too long.";

  if (!form.newPassword.trim() || form.newPassword.length < 8) {
    errors.newPassword = "Use at least 8 characters.";
  } else if (bytes(form.newPassword) > 72) {
    errors.newPassword = "New password must not exceed 72 UTF-8 bytes.";
  } else if (form.currentPassword === form.newPassword) {
    errors.newPassword = "Choose a password different from your current password.";
  }

  if (!form.confirmPassword || form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = "New passwords do not match.";
  }
  return errors;
}

function errorMessage(err) {
  if (err?.response?.status === 401) return "Your session has expired. Sign in again.";
  if (err?.response?.status === 403) return "You do not have permission to change this password.";
  const message = err?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  return err?.response ? "Unable to change your password. Please try again."
    : "Unable to connect to the server. Please try again.";
}

export default function ChangePasswordForm() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [visible, setVisible] = useState({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function reset() {
    setForm(empty);
    setVisible({});
    setErrors({});
    setError("");
  }

  function cancel() {
    reset();
    setOpen(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const nextErrors = validatePasswords(form);
    setErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length) return;

    setPending(true);
    try {
      await changePassword(form);
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        setErrors(Object.fromEntries(fields.flatMap(({ name }) =>
          typeof serverErrors[name] === "string" ? [[name, serverErrors[name]]] : [])));
      }
      setError(errorMessage(err));
      setPending(false);
      return;
    }

    reset();
    setPending(false);
    // Only the current browser's token is removed; existing JWTs on other devices
    // require a separate server-side revocation feature.
    logout();
    toast.success("Password changed. Please sign in using your new password.");
    navigate("/login", { replace: true });
  }

  return (
    <section className="ps-account-card mt-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="ps-avatar"><LockKeyhole size={19} aria-hidden="true" /></span>
          <h2 className="text-xl font-bold">Password & security</h2>
        </div>
        {!open && <button type="button" onClick={() => setOpen(true)}
          className="rounded-xl border border-green-800 px-4 py-2.5 text-sm font-semibold text-green-800 hover:bg-green-50">
          Change password
        </button>}
      </div>
      {open && (
        <form className="mt-6 space-y-5" onSubmit={submit} noValidate>
          {fields.map(({ name, label, autoComplete }) => (
            <div key={name}>
              <label htmlFor={name} className="text-sm font-medium text-slate-900">{label}</label>
              <div className="relative mt-2">
                <input id={name} name={name} type={visible[name] ? "text" : "password"}
                  value={form[name]} autoComplete={autoComplete} disabled={pending} maxLength={72} required
                  aria-invalid={!!errors[name]} aria-describedby={errors[name] ? name + "-error" : undefined}
                  onChange={event => {
                    const value = event.target.value;
                    setForm(current => ({ ...current, [name]: value }));
                    setErrors(current => ({ ...current, [name]: undefined }));
                    setError("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-12 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-200 disabled:opacity-60" />
                <button type="button" disabled={pending}
                  aria-label={(visible[name] ? "Hide " : "Show ") + label.toLowerCase()}
                  onClick={() => setVisible(current => ({ ...current, [name]: !current[name] }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-600">
                  {visible[name] ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors[name] && <p id={name + "-error"} className="mt-1 text-sm text-red-700">{errors[name]}</p>}
              {name === "newPassword" && <p className="mt-1 text-xs text-slate-500">At least 8 characters; no more than 72 UTF-8 bytes.</p>}
            </div>
          ))}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <p className="text-sm text-slate-600">After saving, you will sign in again with your new password.</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={pending} className="rounded-xl bg-green-800 px-5 py-3 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-50">
              {pending ? "Updating…" : "Update password"}
            </button>
            <button type="button" disabled={pending} onClick={cancel}
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

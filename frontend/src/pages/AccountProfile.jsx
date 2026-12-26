import { useEffect, useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getProfile, updateProfile } from "../api/profileApi";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Avatar from "../components/Avatar";
import AvatarEditor from "../components/AvatarEditor";
import AccountPreferences from "../components/AccountPreferences";
import ChangePasswordForm from "../components/ChangePasswordForm";

const emptyForm = { fullName: "", phone: "" };

function profileForm(profile) {
  return { fullName: profile?.fullName || "", phone: profile?.phone || "" };
}

function validate(form) {
  const errors = {};
  if (!form.fullName.trim()) errors.fullName = "Full name is required";
  else if (form.fullName.trim().length > 100) errors.fullName = "Full name cannot exceed 100 characters";
  if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) {
    errors.phone = "Enter a valid 10-digit Indian mobile number";
  }
  return errors;
}

function readableError(error, fallback) {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to access this profile. Please check your account status.";
  if (typeof message === "string" && message.trim()) return message;
  if (!error?.response) return "Unable to connect to the server. Check that your backend is running.";
  return fallback;
}

function Detail({ label, value }) {
  return <div className="ps-detail"><dt>{label}</dt><dd>{value ?? "Not available"}</dd></div>;
}

export default function AccountProfile() {
  const { user, syncProfile, avatarUrl } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (user?.id == null) return;
    const controller = new AbortController();

    setLoading(true);
    setProfile(null);
    setLoadError("");
    setEditing(false);
    setSuccess("");
    setError("");
    setFieldErrors({});

    getProfile({ signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        setProfile(data);
        setForm(profileForm(data));
        syncProfile(data);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setLoadError(readableError(err, "Unable to load your profile."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user?.id, syncProfile, retry]);

  function startEditing() {
    setForm(profileForm(profile));
    setFieldErrors({});
    setError("");
    setSuccess("");
    setEditing(true);
  }

  function cancelEditing() {
    setForm(profileForm(profile));
    setFieldErrors({});
    setError("");
    setEditing(false);
  }

  function changeField(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setFieldErrors(current => ({ ...current, [name]: undefined }));
    setError("");
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const errors = validate(form);
    setFieldErrors(errors);
    setError("");
    setSuccess("");
    if (Object.keys(errors).length) return;

    const payload = { fullName: form.fullName.trim(), phone: form.phone.trim() };
    setSaving(true);
    try {
      const data = await updateProfile(payload);
      syncProfile(data);
      setProfile(data);
      setForm(profileForm(data));
      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        setFieldErrors({
          fullName: typeof serverErrors.fullName === "string" ? serverErrors.fullName : undefined,
          phone: typeof serverErrors.phone === "string" ? serverErrors.phone : undefined
        });
      }
      setError(readableError(err, "Unable to save your profile. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-200 disabled:opacity-60";
  const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50";

  return (
    <div className="ps-account-page">
      <Navbar />
      <main className="ps-account-main" aria-busy={loading}>
        <h1>My Profile</h1>

        {loading ? (
          <div role="status" className="ps-account-card text-slate-600">Loading your profile…</div>
        ) : loadError ? (
          <div className="ps-account-card">
            <p role="alert" className="text-red-700">{loadError}</p>
            <button type="button" className={buttonClass + " mt-4 bg-green-800 text-white"} onClick={() => setRetry(v => v + 1)}>Try again</button>
          </div>
        ) : profile && user?.id === profile.id && (
          <div className="ps-account-card">
            <div className="ps-profile-heading flex-wrap">
              <Avatar name={profile.fullName} src={avatarUrl} large />
              <div className="min-w-0 flex-1"><h2>{profile.fullName}</h2><p>{profile.role}</p></div>
              {!editing && (
                <button type="button" onClick={startEditing} className={buttonClass + " border border-green-800 text-green-800 hover:bg-green-50"}>
                  <Pencil size={17} aria-hidden="true" /> Edit profile
                </button>
              )}
            </div>

            {success && <p role="status" className="mt-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{success}</p>}

            {editing ? (
              <form className="mt-6 space-y-5" onSubmit={save} noValidate>
                <div>
                  <label htmlFor="profile-full-name" className="font-medium text-sm">Full name</label>
                  <input id="profile-full-name" name="fullName" value={form.fullName}
                    type="text" autoComplete="name" maxLength={100} required disabled={saving}
                    onChange={changeField} className={inputClass}
                    aria-invalid={!!fieldErrors.fullName} aria-describedby={fieldErrors.fullName ? "profile-name-error" : undefined} />
                  {fieldErrors.fullName && <p id="profile-name-error" className="mt-1 text-sm text-red-700">{fieldErrors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="profile-phone" className="font-medium text-sm">Mobile number</label>
                  <input id="profile-phone" name="phone" value={form.phone}
                    type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} required disabled={saving}
                    onChange={changeField} className={inputClass}
                    aria-invalid={!!fieldErrors.phone} aria-describedby={fieldErrors.phone ? "profile-phone-error" : undefined} />
                  {fieldErrors.phone && <p id="profile-phone-error" className="mt-1 text-sm text-red-700">{fieldErrors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="profile-email" className="font-medium text-sm">Email address</label>
                  <input id="profile-email" type="email" value={profile.email} readOnly className={inputClass + " bg-slate-100 text-slate-600"} />
                  <p className="mt-1 text-xs text-slate-500">Your login email cannot be changed here.</p>
                </div>

                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                  <button type="submit" disabled={saving} className={buttonClass + " bg-green-800 text-white hover:bg-green-900"}>
                    <Save size={17} aria-hidden="true" /> {saving ? "Saving…" : "Save changes"}
                  </button>
                  <button type="button" disabled={saving} onClick={cancelEditing} className={buttonClass + " border border-slate-300 text-slate-700 hover:bg-slate-50"}>
                    <X size={17} aria-hidden="true" /> Cancel
                  </button>
                </div>
              </form>
            ) : (
              <dl className="ps-detail-grid">
                <Detail label="Full name" value={profile.fullName} />
                <Detail label="Email address" value={profile.email} />
                <Detail label="Mobile number" value={profile.phone} />
                <Detail label="Account role" value={profile.role} />
                <Detail label="Account status" value={profile.enabled ? "Active" : "Disabled"} />
                {profile.role === "OWNER" && <Detail label="Owner verification" value={profile.approved ? "Approved" : "Pending approval"} />}
              </dl>
            )}
          </div>
        )}
        {!loading && !loadError && profile?.enabled && profile.id === user?.id && !editing && (
          <>
            <AvatarEditor />
            <ChangePasswordForm />
            <AccountPreferences role={profile.role} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

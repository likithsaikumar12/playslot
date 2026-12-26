import { useEffect, useId, useState } from "react";
import { Bell, ShieldCheck } from "lucide-react";
import { getPreferences, savePreferences } from "../api/preferencesApi";

const defaults = { activityEmails: false, productUpdates: false };

function normalize(data) {
  return {
    activityEmails: data?.activityEmails === true,
    productUpdates: data?.productUpdates === true
  };
}

function errorMessage(error) {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "Your account cannot change these settings.";
  if (!error?.response) return "Unable to connect to the backend.";
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  return "Unable to access your settings. Please try again.";
}

const activityText = {
  PLAYER: ["Booking reminders", "Optional reminders about upcoming sports bookings."],
  OWNER: ["Venue and booking reminders", "Optional reminders about upcoming reservations and venue activity."],
  ADMIN: ["Platform activity summaries", "Optional summaries of platform activity."]
};

function Toggle({ label, description, checked, onChange, disabled }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 py-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{label}</span>
        <span id={id + "-description"} className="mt-1 block text-sm text-slate-600">{description}</span>
      </span>
      <span className="relative shrink-0">
        <input type="checkbox" role="switch" id={id} checked={checked} disabled={disabled}
          aria-describedby={id + "-description"} onChange={event => onChange(event.target.checked)}
          className="peer sr-only" />
        <span aria-hidden="true" className="block h-7 w-12 rounded-full bg-slate-300 transition peer-checked:bg-green-800 peer-focus-visible:ring-2 peer-focus-visible:ring-green-700 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />
        <span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export default function AccountPreferences({ role }) {
  const [saved, setSaved] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    setSuccess("");
    setError("");

    getPreferences({ signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        const clean = normalize(data);
        setSaved(clean);
        setDraft(clean);
      })
      .catch(err => {
        if (!controller.signal.aborted) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [retry]);

  const dirty = draft.activityEmails !== saved.activityEmails || draft.productUpdates !== saved.productUpdates;
  const [activityLabel, activityDescription] = activityText[role] || activityText.PLAYER;

  function change(name, value) {
    setDraft(current => ({ ...current, [name]: value }));
    setError("");
    setSuccess("");
  }

  function cancel() {
    setDraft(saved);
    setError("");
    setSuccess("");
  }

  async function save(event) {
    event.preventDefault();
    if (saving || !dirty) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const result = normalize(await savePreferences(draft));
      setSaved(result);
      setDraft(result);
      setSuccess("Your account preferences have been saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="ps-account-card mt-6" aria-busy={loading || saving}>
      <div className="flex items-center gap-3">
        <span className="ps-avatar"><Bell size={19} aria-hidden="true" /></span>
        <h2 className="text-xl font-bold">Account settings</h2>
      </div>
      <p className="mt-3 text-sm text-slate-600">Set your optional email preferences. Email delivery has not been enabled yet.</p>

      {loading ? (
        <p className="mt-5 text-sm text-slate-500" role="status">Loading preferences…</p>
      ) : loadError ? (
        <div className="mt-5">
          <p className="text-sm text-red-700" role="alert">{loadError}</p>
          <button type="button" onClick={() => setRetry(value => value + 1)}
            className="mt-3 rounded-xl border border-green-800 px-4 py-2 text-sm font-semibold text-green-800">Try again</button>
        </div>
      ) : (
        <form className="mt-4" onSubmit={save}>
          <div className="divide-y divide-slate-100">
            <Toggle label={activityLabel} description={activityDescription} checked={draft.activityEmails}
              onChange={value => change("activityEmails", value)} disabled={saving} />
            <Toggle label="Product updates" description="Optional PlaySlot feature announcements and offers."
              checked={draft.productUpdates} onChange={value => change("productUpdates", value)} disabled={saving} />
          </div>

          <div className="mt-3 flex items-start gap-3 rounded-xl bg-[#edf5ef] p-4">
            <ShieldCheck size={21} className="shrink-0 text-green-800" aria-hidden="true" />
            <div>
              <p className="font-semibold text-green-950">Essential account and transaction notices</p>
              <p className="mt-1 text-sm text-slate-600">Password changes, account security and essential booking/payment notices will not be controlled by the optional email switches once those services are enabled.</p>
            </div>
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={saving || !dirty}
              className="rounded-xl bg-green-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-50">
              {saving ? "Saving…" : "Save preferences"}
            </button>
            <button type="button" onClick={cancel} disabled={saving || !dirty}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

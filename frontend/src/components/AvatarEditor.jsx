import { useEffect, useRef, useState } from "react";
import { Camera, Upload, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { removeAvatar, uploadAvatar } from "../api/avatarApi";
import Avatar from "./Avatar";

const MAX_BYTES = 2 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png"];

function validateFile(file) {
  if (!file || !file.size) return "Choose a picture first.";
  if (!allowedTypes.includes(file.type)) return "Only JPG and PNG pictures are accepted.";
  if (file.size > MAX_BYTES) return "Choose an image that is 2 MB or smaller.";
  return "";
}
function readableError(error) {
  const status = error?.response?.status;
  if (status === 413) return "The image is too large. Choose a picture up to 2 MB.";
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "Your account cannot update this picture.";
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  return error?.response ? "Unable to update the profile picture. Please try another image."
    : "Unable to connect to the backend.";
}

export default function AvatarEditor() {
  const { user, avatarUrl, avatarLoading, avatarError, refreshAvatar } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    setPreviewFailed(false);
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clearSelection() {
    setFile(null);
    setPreview(null);
    setPreviewFailed(false);
    if (input.current) input.current.value = "";
  }

  function select(event) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    setSuccess("");
    setConfirmRemove(false);
    const validation = validateFile(chosen);
    setError(validation);
    if (validation) clearSelection();
    else setFile(chosen);
  }

  async function save() {
    const validation = validateFile(file);
    if (validation || previewFailed) {
      setError(validation || "This picture could not be opened.");
      return;
    }
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await uploadAvatar(file);
      clearSelection();
      refreshAvatar();
      setSuccess("Profile picture updated.");
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await removeAvatar();
      clearSelection();
      setConfirmRemove(false);
      refreshAvatar();
      setSuccess("Profile picture removed.");
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ps-account-card mt-6">
      <div className="flex items-center gap-3">
        <span className="ps-avatar"><Camera size={19} aria-hidden="true" /></span>
        <h2 className="text-xl font-bold">Profile picture</h2>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-green-50 flex items-center justify-center">
          {preview && !previewFailed ? (
            <img src={preview} alt="Selected profile picture preview" className="h-full w-full object-cover"
              onError={() => setPreviewFailed(true)} />
          ) : avatarUrl ? (
            <img src={avatarUrl} alt="Current profile picture" className="h-full w-full object-cover" />
          ) : <Avatar name={user?.fullName} large />}
        </div>
        <div className="flex-1 min-w-40">
          <p className="text-sm text-slate-600">JPG or PNG, up to 2 MB. Your image is cropped to a square.</p>
          <input ref={input} type="file" accept="image/jpeg,image/png" id="avatar-file" className="sr-only"
            onChange={select} disabled={busy} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => input.current?.click()}
              className="rounded-xl border border-green-800 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 disabled:opacity-50">Choose picture</button>
            {avatarUrl && !file && !confirmRemove && (
              <button type="button" disabled={busy || avatarLoading} onClick={() => { setConfirmRemove(true); setError(""); setSuccess(""); }}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
                <Trash2 size={16} /> Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {avatarLoading && <p role="status" className="mt-3 text-sm text-slate-500">Loading picture…</p>}
      {avatarError && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        Could not load your picture.
        <button type="button" onClick={refreshAvatar} className="font-semibold text-green-800 underline">Try again</button>
      </div>}

      {file && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={busy || previewFailed}
            className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            <Upload size={17} /> {busy ? "Uploading…" : "Save picture"}
          </button>
          <button type="button" onClick={() => { clearSelection(); setError(""); }} disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium disabled:opacity-50">
            <X size={17} /> Cancel
          </button>
        </div>
      )}

      {confirmRemove && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm">
          <p>Remove your current profile picture?</p>
          <div className="mt-2 flex gap-3">
            <button type="button" onClick={remove} disabled={busy} className="font-semibold text-red-700 disabled:opacity-50">{busy ? "Removing…" : "Yes, remove"}</button>
            <button type="button" onClick={() => setConfirmRemove(false)} disabled={busy} className="font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
          </div>
        </div>
      )}
      {(error || previewFailed) && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error || "This picture could not be opened."}</p>}
      {success && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}
    </section>
  );
}

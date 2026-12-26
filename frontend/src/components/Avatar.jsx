import { useEffect, useState } from "react";

export default function Avatar({ name, src, large = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const initials = (name || "User").trim().split(/\s+/).slice(0, 2)
    .map(word => word[0] || "").join("").toUpperCase() || "U";

  return (
    <span className={"ps-avatar overflow-hidden relative" + (large ? " ps-avatar-large" : "")} aria-hidden="true">
      {src && !failed ? (
        <img src={src} alt="" onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full rounded-full object-cover" />
      ) : <span className={large ? "text-2xl" : ""}>{initials}</span>}
    </span>
  );
}

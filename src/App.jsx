import { useCallback, useEffect, useRef, useState } from "react";
import { Authenticator } from "@aws-amplify/ui-react";
import { fetchAuthSession } from "aws-amplify/auth";
import {
  listPhotosRest,
  listPhotosGraphQL,
  uploadPhoto,
  deletePhoto,
  renamePhoto,
} from "./api.js";

const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const authComponents = {
  Header() {
    return (
      <div className="auth-brand">
        <span className="logo">☁</span>
        <h1>CloudSnap</h1>
        <p>Your private cloud photo gallery</p>
      </div>
    );
  },
};

function safeUrl(value) {
  try {
    const u = new URL(value);
    if (u.protocol === "https:" || u.protocol === "blob:") return u.href;
  } catch {
    // invalid URL
  }
  return "";
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type}`} role="status">
      {toast.message}
    </div>
  );
}

function Lightbox({ photo, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!photo) return null;
  return (
    <div className="lightbox" onClick={onClose} role="dialog">
      <button className="lightbox-close" onClick={onClose} aria-label="Close">
        ✕
      </button>
      <img
        src={safeUrl(photo.url)}
        alt={photo.fileName}
        onClick={(e) => e.stopPropagation()}
      />
      <p>
        {photo.fileName} · {formatDate(photo.createdAt)}
      </p>
      <a
        className="btn primary"
        href={photo.downloadUrl}
        onClick={(e) => e.stopPropagation()}
      >
        Download
      </a>
    </div>
  );
}

function Gallery({ refreshKey, goUpload }) {
  const [state, setState] = useState({
    status: "loading",
    photos: [],
    error: "",
  });
  const [selected, setSelected] = useState(null);
  const closeLightbox = useCallback(() => setSelected(null), []);

  async function remove(photo) {
    if (!window.confirm(`Delete "${photo.fileName}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deletePhoto(photo.photoId);
      setState((s) => ({
        ...s,
        photos: s.photos.filter((p) => p.photoId !== photo.photoId),
      }));
    } catch (e) {
      window.alert(`Could not delete: ${e.message}`);
    }
  }

  async function rename(photo) {
    const name = window.prompt("New name for this photo:", photo.fileName);
    if (name === null) return;
    const clean = name.trim();
    if (!clean || clean === photo.fileName) return;
    try {
      await renamePhoto(photo.photoId, clean);
      setState((s) => ({
        ...s,
        photos: s.photos.map((p) =>
          p.photoId === photo.photoId ? { ...p, fileName: clean } : p,
        ),
      }));
    } catch (e) {
      window.alert(`Could not rename: ${e.message}`);
    }
  }

  useEffect(() => {
    let cancelled = false;
    listPhotosRest()
      .then((data) => {
        if (!cancelled) {
          setState({ status: "done", photos: data.photos, error: "" });
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setState({ status: "error", photos: [], error: e.message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (state.status === "loading") {
    return (
      <div className="grid">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="skeleton" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="empty">
        <h3>Could not load your photos</h3>
        <p>{state.error}</p>
        <p>Try signing out and in again.</p>
      </div>
    );
  }

  if (state.photos.length === 0) {
    return (
      <div className="empty">
        <div className="empty-icon">🖼</div>
        <h3>No photos yet</h3>
        <p>Upload your first picture to start your gallery.</p>
        <button className="btn primary" onClick={goUpload}>
          Upload a photo
        </button>
      </div>
    );
  }

  return (
    <>
      <p className="muted">
        {state.photos.length} photo{state.photos.length === 1 ? "" : "s"}
      </p>
      <div className="grid">
        {state.photos.map((p) => (
          <figure key={p.photoId} className="card">
            <button className="thumb" onClick={() => setSelected(p)}>
              <img src={safeUrl(p.url)} alt={p.fileName} loading="lazy" />
            </button>
            <figcaption>
              <strong title={p.fileName}>{p.fileName}</strong>
              <span>{formatDate(p.createdAt)}</span>
              <div className="actions">
                <a
                  className="btn mini icon"
                  href={safeUrl(p.downloadUrl)}
                  title="Download"
                  aria-label={`Download ${p.fileName}`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 10 5 5 5-5" />
                    <path d="M5 21h14" />
                  </svg>
                </a>
                <button
                  className="btn mini icon"
                  onClick={() => rename(p)}
                  title="Rename"
                  aria-label={`Rename ${p.fileName}`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
                <button
                  className="btn mini danger icon"
                  onClick={() => remove(p)}
                  title="Delete"
                  aria-label={`Delete ${p.fileName}`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                  </svg>
                </button>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      <Lightbox photo={selected} onClose={closeLightbox} />
    </>
  );
}

function Upload({ onDone, notify }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  function pick(f) {
    if (!f) return;
    if (!TYPES.includes(f.type)) {
      notify("Please choose a JPG, PNG, GIF or WebP image.", "error");
      return;
    }
    if (f.size > MAX_SIZE) {
      notify("File is too large. Maximum size is 5 MB.", "error");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setProgress(0);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function clear() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function send() {
    setBusy(true);
    try {
      await uploadPhoto(file, setProgress);
      notify("Photo uploaded successfully!", "success");
      clear();
      onDone();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h2>Upload a photo</h2>
      {!file ? (
        <div
          className={`dropzone ${drag ? "drag" : ""}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pick(e.dataTransfer.files[0]);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter") inputRef.current.click();
          }}
        >
          <div className="empty-icon">⬆</div>
          <p>
            <strong>Click to choose</strong> or drag and drop
          </p>
          <span className="muted">JPG, PNG, GIF or WebP · up to 5 MB</span>
        </div>
      ) : (
        <div className="preview">
          <img src={safeUrl(preview)} alt="Preview" />
          <p>
            <strong>{file.name}</strong>
            <span className="muted"> · {(file.size / 1024).toFixed(0)} KB</span>
          </p>
          {busy && (
            <div className="bar">
              <div className="bar-fill" style={{ width: `${progress}%` }} />
            </div>
          )}
          <div className="row">
            <button className="btn" onClick={clear} disabled={busy}>
              Cancel
            </button>
            <button className="btn primary" onClick={send} disabled={busy}>
              {busy ? `Uploading ${progress}%` : "Upload"}
            </button>
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        hidden
        onChange={(e) => pick(e.target.files[0])}
      />
    </div>
  );
}

function Profile({ info }) {
  return (
    <div className="panel profile">
      <div className="avatar big">{info.initial}</div>
      <h2>{info.email || "Loading..."}</h2>
      <div className="chips">
        {info.groups.length === 0 ? (
          <span className="chip">No group yet</span>
        ) : (
          info.groups.map((g) => (
            <span key={g} className="chip">
              {g}
            </span>
          ))
        )}
      </div>
      <div className="stat">
        <strong>{info.count ?? "..."}</strong>
        <span>photos in your gallery</span>
      </div>
      {info.groups.length === 0 && (
        <p className="muted">
          Groups appear after you sign out and sign in again.
        </p>
      )}
    </div>
  );
}

function Shell({ signOut }) {
  const [tab, setTab] = useState("gallery");
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [info, setInfo] = useState({
    email: "",
    initial: "?",
    groups: [],
    count: null,
  });

  const notify = useCallback((message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { tokens } = await fetchAuthSession();
      const payload = tokens.idToken.payload;
      let count;
      try {
        count = (await listPhotosGraphQL()).length;
      } catch {
        try {
          count = (await listPhotosRest()).photos.length;
        } catch {
          count = null;
        }
      }
      if (!cancelled) {
        setInfo({
          email: payload.email || "",
          initial: (payload.email || "?").charAt(0).toUpperCase(),
          groups: payload["cognito:groups"] || [],
          count,
        });
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const tabs = [
    ["gallery", "Gallery"],
    ["upload", "Upload"],
    ["profile", "Profile"],
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">☁</span> CloudSnap
        </div>
        <nav>
          {tabs.map(([id, label]) => (
            <button
              key={id}
              className={`tab ${tab === id ? "active" : ""}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="user">
          <div className="avatar">{info.initial}</div>
          <button className="btn small" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main>
        {tab === "gallery" && (
          <Gallery refreshKey={refreshKey} goUpload={() => setTab("upload")} />
        )}
        {tab === "upload" && (
          <Upload
            notify={notify}
            onDone={() => {
              setRefreshKey((k) => k + 1);
              setTab("gallery");
            }}
          />
        )}
        {tab === "profile" && <Profile info={info} />}
      </main>
      <Toast toast={toast} />
    </div>
  );
}

export default function App() {
  return (
    <Authenticator
      socialProviders={["google"]}
      loginMechanisms={["email"]}
      components={authComponents}
    >
      {({ signOut }) => <Shell signOut={signOut} />}
    </Authenticator>
  );
}

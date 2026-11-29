import { useEffect, useState } from "react";
import { Authenticator } from "@aws-amplify/ui-react";
import { fetchAuthSession } from "aws-amplify/auth";
import { listPhotosRest, listPhotosGraphQL, uploadPhoto } from "./api.js";

const MAX_SIZE = 5 * 1024 * 1024;

function Gallery({ refreshKey }) {
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listPhotosRest()
      .then((data) => {
        if (!cancelled) setPhotos(data.photos);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (error) return <p className="error">{error}</p>;
  if (photos.length === 0) return <p>No photos yet. Upload your first one!</p>;
  return (
    <div className="grid">
      {photos.map((p) => (
        <figure key={p.photoId}>
          <img src={p.url} alt={p.fileName} />
          <figcaption>{p.fileName}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Upload({ onDone }) {
  const [status, setStatus] = useState("");

  async function handleChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_SIZE) {
      setStatus("File too large (max 5 MB).");
      return;
    }
    setStatus("Uploading...");
    try {
      await uploadPhoto(file);
      setStatus("Upload complete!");
      onDone();
    } catch (err) {
      setStatus(`Error: ${err.message}`);
    }
  }

  return (
    <div>
      <h2>Upload a photo</h2>
      <input type="file" accept="image/*" onChange={handleChange} />
      <p>{status}</p>
    </div>
  );
}

function Profile() {
  const [info, setInfo] = useState({ email: "", groups: [], count: null });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { tokens } = await fetchAuthSession();
      const payload = tokens.idToken.payload;
      const photos = await listPhotosGraphQL();
      if (!cancelled) {
        setInfo({
          email: payload.email,
          groups: payload["cognito:groups"] || [],
          count: photos.length,
        });
      }
    }
    load().catch((e) => console.error(e));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h2>Profile</h2>
      <p>Email: {info.email}</p>
      <p>
        Groups: {info.groups.join(", ") || "none yet (sign out and in again)"}
      </p>
      <p>Photos (from GraphQL): {info.count ?? "..."}</p>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("gallery");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Authenticator socialProviders={["google"]} loginMechanisms={["email"]}>
      {({ signOut }) => (
        <div className="app">
          <header>
            <h1>CloudSnap</h1>
            <nav>
              <button onClick={() => setTab("gallery")}>Gallery</button>
              <button onClick={() => setTab("upload")}>Upload</button>
              <button onClick={() => setTab("profile")}>Profile</button>
              <button onClick={signOut}>Sign out</button>
            </nav>
          </header>
          <main>
            {tab === "gallery" && <Gallery refreshKey={refreshKey} />}
            {tab === "upload" && (
              <Upload
                onDone={() => {
                  setRefreshKey((k) => k + 1);
                  setTab("gallery");
                }}
              />
            )}
            {tab === "profile" && <Profile />}
          </main>
        </div>
      )}
    </Authenticator>
  );
}

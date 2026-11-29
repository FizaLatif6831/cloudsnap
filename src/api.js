import { fetchAuthSession } from "aws-amplify/auth";
import { apiUrl, graphqlUrl } from "./config.js";

async function getToken() {
  const { tokens } = await fetchAuthSession();
  return tokens.idToken.toString();
}

async function restFetch(path, options = {}) {
  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: await getToken(),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

function putToS3(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`status ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Failed to fetch"));
    xhr.send(file);
  });
}

export async function listPhotosRest() {
  return restFetch("/photos");
}

export async function uploadPhoto(file, onProgress) {
  let meta;
  try {
    meta = await restFetch("/upload-url", {
      method: "POST",
      body: JSON.stringify({ fileName: file.name, contentType: file.type }),
    });
  } catch (e) {
    throw new Error(`Could not start upload: ${e.message}`, { cause: e });
  }
  try {
    await putToS3(meta.uploadUrl, file, onProgress);
  } catch (e) {
    throw new Error(`Could not save to storage: ${e.message}`, { cause: e });
  }
  return meta.photoId;
}

export async function listPhotosGraphQL() {
  const res = await fetch(graphqlUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: await getToken(),
    },
    body: JSON.stringify({
      query: "query { listMyPhotos { photoId fileName s3Key createdAt } }",
    }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data.listMyPhotos;
}

export async function deletePhoto(photoId) {
  return restFetch(`/photos/${photoId}`, { method: "DELETE" });
}

export async function renamePhoto(photoId, fileName) {
  return restFetch(`/photos/${photoId}`, {
    method: "PUT",
    body: JSON.stringify({ fileName }),
  });
}

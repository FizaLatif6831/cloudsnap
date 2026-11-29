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
  if (!res.ok)
    throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export async function listPhotosRest() {
  return restFetch("/photos");
}

export async function uploadPhoto(file) {
  let meta;
  try {
    meta = await restFetch("/upload-url", {
      method: "POST",
      body: JSON.stringify({ fileName: file.name, contentType: file.type }),
    });
  } catch (e) {
    throw new Error(`STEP 1 failed (API Gateway): ${e.message}`, { cause: e });
  }
  try {
    const put = await fetch(meta.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!put.ok) throw new Error(`status ${put.status}`);
  } catch (e) {
    throw new Error(`STEP 2 failed (S3): ${e.message}`, { cause: e });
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

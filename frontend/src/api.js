const BASE = (
  import.meta.env.VITE_API_BASE || "https://backendvaanavil.onrender.com"
).replace(/\/$/, "");

async function req(path, { method = "GET", body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    const d = data?.detail;
    const msg =
      typeof d === "string"
        ? d
        : Array.isArray(d)
        ? d.map((x) => x.msg).join(", ")
        : "Something went wrong. Please try again.";

    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }

  return data;
}

// GET Cache
const cache = new Map();

export function cached(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      req(path).catch((e) => {
        cache.delete(path);
        throw e;
      })
    );
  }
  return cache.get(path);
}

export const api = {
  get: (p, token) => req(p, { token }),
  post: (p, body, token) => req(p, { method: "POST", body, token }),
  put: (p, body, token) => req(p, { method: "PUT", body, token }),
  patch: (p, body, token) => req(p, { method: "PATCH", body, token }),
  del: (p, token) => req(p, { method: "DELETE", token }),
};

export const apiBase = BASE;

export async function upload(file, token, kind = "image") {
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch(
    `${BASE}/api/admin/upload?kind=${kind}`,
    {
      method: "POST",
      body: fd,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const d = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      typeof d.detail === "string" ? d.detail : "Upload failed"
    );
  }

  return d.url;
}
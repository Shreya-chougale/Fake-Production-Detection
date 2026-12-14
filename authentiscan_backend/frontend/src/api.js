// Dev (vite on :5173) talks to the backend on :8000; in production the backend serves this site itself.
//export const API = import.meta.env.VITE_API ?? (location.port === "5173" ? "http://localhost:8000" : "");
<<<<<<< HEAD
export const API = import.meta.env.VITE_API || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");
const store = (() => { try { localStorage.setItem("t", "1"); localStorage.removeItem("t"); return localStorage; } catch { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
=======
export const API =
  import.meta.env.VITE_API ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");
const store = (() => {
  try {
    localStorage.setItem("t", "1");
    localStorage.removeItem("t");
    return localStorage;
  } catch {
    const m = {};
    return {
      getItem: (k) => (k in m ? m[k] : null),
      setItem: (k, v) => {
        m[k] = String(v);
      },
      removeItem: (k) => {
        delete m[k];
      },
    };
  }
})();
>>>>>>> e4f4eb8 (Update OCR,barcode verification,database,and frontend)
export const getToken = () => store.getItem("token");
export const getUser = () => {
  try {
    return JSON.parse(store.getItem("user"));
  } catch {
    return null;
  }
};
export const saveAuth = (d) => {
  store.setItem("token", d.token);
  store.setItem("user", JSON.stringify(d.user));
};
export const logout = () => {
  store.removeItem("token");
  store.removeItem("user");
};
export async function api(path, { method = "GET", json, form } = {}) {
  const headers = {};
  if (getToken()) headers.Authorization = "Bearer " + getToken();
  if (json) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, {
    method,
    headers,
    body: form || (json ? JSON.stringify(json) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Request failed (" + res.status + ")",
    );
  return data;
}

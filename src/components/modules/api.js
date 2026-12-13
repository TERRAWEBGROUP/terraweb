import Cookies from "js-cookie";
import { useCallback, useEffect, useRef, useState } from "react";

export const API_BASE =
  process.env.REACT_APP_API_BASE || "https://api.terraweb.africa";

export function sessionUserId() {
  // The dashboard stores NULL database ids as the literal cookie values
  // "null"/"undefined" (js-cookie stringifies them), which the API cannot
  // resolve. Skip those and fall back to the other session cookie.
  const candidates = [Cookies.get("sessioniduser"), Cookies.get("sessionidadmin")];
  for (let i = 0; i < candidates.length; i += 1) {
    const value = candidates[i];
    if (!value) continue;
    const text = String(value).trim();
    if (!text || text === "null" || text === "undefined") continue;
    return text;
  }
  return "";
}

export function buildQuery(query) {
  if (!query) return "";
  const params = new URLSearchParams();
  Object.keys(query).forEach((key) => {
    const value = query[key];
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });
  const text = params.toString();
  return text ? "?" + text : "";
}

export async function api(path, options) {
  const opts = options || {};
  const headers = { "x-user-id": sessionUserId() };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(API_BASE + path + buildQuery(opts.query), {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const raw = await response.text();
  let payload = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch (err) {
    payload = raw;
  }

  if (!response.ok) {
    const message =
      (payload && payload.error) ||
      (typeof payload === "string" && payload) ||
      response.statusText ||
      "Request failed";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

// Small data-fetching hook used by the module screens.
export function useApi(path, deps) {
  const [state, setState] = useState({
    data: null,
    loading: !!path,
    error: null,
  });
  const requestId = useRef(0);

  const reload = useCallback(() => {
    if (!path) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    const current = ++requestId.current;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    api(path)
      .then((payload) => {
        if (current === requestId.current) {
          setState({ data: payload, loading: false, error: null });
        }
      })
      .catch((err) => {
        if (current === requestId.current) {
          setState({ data: null, loading: false, error: err.message });
        }
      });
  }, [path]);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload].concat(deps || []));

  return { ...state, reload };
}

// Keeps text filters from firing a request on every keystroke.
export function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay === undefined ? 350 : delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// Company users through the existing dashboard endpoint. Used where the
// module-role endpoint is not available (for example a store manager granting
// store access). Returns an empty list when the session has no admin id.
export async function companyUsers() {
  const adminid = Cookies.get("sessionidadmin");
  if (!adminid) return [];
  const response = await fetch(API_BASE + "/getusers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ adminid }),
  });
  if (!response.ok) return [];
  const payload = await response.json();
  return Array.isArray(payload) ? payload : [];
}

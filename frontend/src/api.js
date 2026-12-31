const API = import.meta.env.VITE_API_URL;
export async function api(path, body) {
  const res = await fetch(API + path, body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Request failed: " + res.status);
  return res.json();
}
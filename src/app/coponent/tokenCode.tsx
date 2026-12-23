export default function tokenCode() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

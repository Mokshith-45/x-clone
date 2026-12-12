// Swap for real API calls in the backend stage.
export function read<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(`x2.${key}`);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(`x2.${key}`, JSON.stringify(value));
  } catch {}
}

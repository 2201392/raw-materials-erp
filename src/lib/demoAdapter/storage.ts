// Demo Data Adapter — تخزين محلي منظم مع Persistence حقيقي (localStorage)،
// منفصل تماماً عن مكونات الواجهة (Part 5 و Part 9 من المواصفة).
const PREFIX = 'rm_erp_demo:';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export const demoStore = {
  get: read,
  set: write,
  isSeeded(): boolean {
    return localStorage.getItem(PREFIX + 'seeded') === '1';
  },
  markSeeded(): void {
    localStorage.setItem(PREFIX + 'seeded', '1');
  },
  resetAll(): void {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  },
};

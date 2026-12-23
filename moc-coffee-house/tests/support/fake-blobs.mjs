/** Bản thay thế Netlify Blobs trong bộ nhớ, giữ đúng ngữ nghĩa `onlyIfNew` và `type`. */
export function createFakeBlobs() {
  const entries = new Map();
  const tick = () => new Promise((resolve) => setImmediate(resolve));
  return {
    entries,
    async get(key, { type = 'text' } = {}) {
      await tick();
      if (!entries.has(key)) return null;
      return type === 'json' ? JSON.parse(entries.get(key)) : entries.get(key);
    },
    async setJSON(key, value, { onlyIfNew = false } = {}) {
      await tick();
      if (onlyIfNew && entries.has(key)) return { modified: false };
      entries.set(key, JSON.stringify(value));
      return { modified: true };
    },
    async list({ prefix = '' } = {}) {
      return {
        blobs: [...entries.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key })),
      };
    },
    async delete(key) {
      entries.delete(key);
    },
  };
}

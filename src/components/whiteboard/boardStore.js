// Named boards stored in the browser's IndexedDB (no server needed).
const DB_NAME = "whiteboard";
const STORE = "boards";

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Could not open browser storage."));
  });
}

async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error || new Error("Storage error."));
      tx.onabort = () => reject(tx.error || new Error("Storage is full or blocked."));
    });
  } finally {
    db.close();
  }
}

export async function listBoards() {
  const all = await run("readonly", (s) => s.getAll());
  return all
    .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getBoard(id) {
  const b = await run("readonly", (s) => s.get(id));
  if (!b) throw new Error("Board not found.");
  return b;
}

// Pass an existing id to overwrite, or omit it to create a new board.
export async function saveBoard({ id, name, shapes }) {
  const board = { id: id || crypto.randomUUID(), name, shapes, updatedAt: new Date().toISOString() };
  await run("readwrite", (s) => s.put(board));
  return { id: board.id, name: board.name };
}

export async function deleteBoard(id) {
  await run("readwrite", (s) => s.delete(id));
}

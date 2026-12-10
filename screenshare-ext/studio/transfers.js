// One-use blobs shared between extension pages and the service worker.
// Wait for commit before handing an ID to another context.
async function transaction(run) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('snapdrop-transfers', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('images').createIndex('created', 'created');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('images', 'readwrite');
      const result = run(tx.objectStore('images'));
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(tx.error || new Error('Image transfer interrupted.'));
    });
  } finally {
    db.close();
  }
}

export function clearExpired() {
  return transaction(store => {
    const expired = IDBKeyRange.upperBound(Date.now() - 5 * 60_000);
    store.index('created').openKeyCursor(expired).onsuccess = event => {
      const cursor = event.target.result;
      if (cursor) {
        store.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
  });
}

export async function stageImage(blob, owner) {
  await clearExpired();
  const key = crypto.randomUUID();
  await transaction(store => store.add({ blob, owner, created: Date.now() }, key));
  return key;
}

export async function takeImage(key, owner) {
  const entry = await transaction(store => {
    const request = store.get(key);
    store.delete(key);
    return request;
  });
  if (!entry || (entry.owner && entry.owner!==owner)) throw new Error('This image is no longer available. Capture the tab again.');
  return entry.blob;
}

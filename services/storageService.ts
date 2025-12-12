
export interface BrowserInfo {
  browserName: string;
  userAgent: string;
  hasIndexedDB: boolean;
  hasPouchDB: boolean;
}

export const getBrowserInfo = (): BrowserInfo => {
  const userAgent = navigator.userAgent;
  let browserName = "Unknown";

  // Simple detection logic
  if ((navigator as any).userAgentData) {
    const brands = (navigator as any).userAgentData.brands;
    if (brands && brands.length > 0) {
        browserName = brands.map((b: any) => b.brand).join(', ');
    }
  } else {
      if (userAgent.match(/chrome|chromium|crios/i)) {
        browserName = "Chrome";
      } else if (userAgent.match(/firefox|fxios/i)) {
        browserName = "Firefox";
      } else if (userAgent.match(/safari/i)) {
        browserName = "Safari";
      } else if (userAgent.match(/opr\//i)) {
        browserName = "Opera";
      } else if (userAgent.match(/edg/i)) {
        browserName = "Edge";
      }
  }

  return {
    browserName,
    userAgent,
    hasIndexedDB: !!window.indexedDB,
    hasPouchDB: !!(window as any).PouchDB
  };
};

// PouchDB Interaction
let dbInstance: any = null;

export const initDB = (dbName: string) => {
  const PouchDB = (window as any).PouchDB;
  if (!PouchDB) throw new Error("PouchDB is not loaded");
  dbInstance = new PouchDB(dbName);
  return dbInstance;
};

export const addDocument = async (doc: any) => {
  if (!dbInstance) throw new Error("Database not initialized");
  return dbInstance.post(doc);
};

export const getAllDocuments = async () => {
  if (!dbInstance) throw new Error("Database not initialized");
  const result = await dbInstance.allDocs({ include_docs: true, descending: true });
  return result.rows.map((row: any) => row.doc);
};

export const syncDatabase = (remoteURL: string) => {
   if (!dbInstance) throw new Error("Database not initialized");
   return dbInstance.sync(remoteURL, {
     live: true,
     retry: true
   });
};

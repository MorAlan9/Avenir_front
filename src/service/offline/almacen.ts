// Base de datos del dispositivo (IndexedDB) para el modo sin conexión: memoria de lecturas y cola de cambios pendientes.
// Si el navegador no la permite (modo privado, tests), se usa memoria: sigue andando, solo que no sobrevive al cerrar la pestaña.
import type { OpCola } from "./reglas";

export interface EntradaCache { clave: string; usuario: string; ruta: string; url: string; datos: unknown; guardadoEn: number }

const NOMBRE = "avenir-offline";
let abierta: Promise<IDBDatabase | null> | null = null;
const memoria = { cache: new Map<string, EntradaCache>(), cola: new Map<string, OpCola>() };

function abrir(): Promise<IDBDatabase | null> {
    if (abierta) return abierta;
    abierta = new Promise((resolver) => {
        try {
            if (typeof indexedDB === "undefined") return resolver(null);
            const pedido = indexedDB.open(NOMBRE, 1);
            pedido.onupgradeneeded = () => {
                const db = pedido.result;
                if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache", { keyPath: "clave" });
                if (!db.objectStoreNames.contains("cola")) db.createObjectStore("cola", { keyPath: "id" });
            };
            pedido.onsuccess = () => resolver(pedido.result);
            pedido.onerror = () => resolver(null);
            pedido.onblocked = () => resolver(null);
        } catch {
            resolver(null);
        }
    });
    return abierta;
}

function pedir<T>(db: IDBDatabase, tienda: "cache" | "cola", modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
    return new Promise((resolver) => {
        try {
            const tx = db.transaction(tienda, modo);
            const r = fn(tx.objectStore(tienda));
            tx.oncomplete = () => resolver(r.result);
            tx.onerror = () => resolver(undefined);
            tx.onabort = () => resolver(undefined);
        } catch {
            resolver(undefined);
        }
    });
}

export async function leerCache(clave: string): Promise<EntradaCache | undefined> {
    const db = await abrir();
    return db ? await pedir<EntradaCache>(db, "cache", "readonly", (s) => s.get(clave)) : memoria.cache.get(clave);
}
export async function guardarCache(e: EntradaCache): Promise<void> {
    const db = await abrir();
    if (db) await pedir(db, "cache", "readwrite", (s) => s.put(e)); else memoria.cache.set(e.clave, e);
}
export async function listarCache(usuario: string): Promise<EntradaCache[]> {
    const db = await abrir();
    const todo = db ? ((await pedir<EntradaCache[]>(db, "cache", "readonly", (s) => s.getAll())) ?? []) : [...memoria.cache.values()];
    return todo.filter((e) => e.usuario === usuario);
}
export async function borrarCache(clave: string): Promise<void> {
    const db = await abrir();
    if (db) await pedir(db, "cache", "readwrite", (s) => s.delete(clave)); else memoria.cache.delete(clave);
}
/** Al cerrar sesión se borra lo leído (datos de la persona), pero NO los cambios pendientes de enviar. */
export async function vaciarCache(): Promise<void> {
    const db = await abrir();
    if (db) await pedir(db, "cache", "readwrite", (s) => s.clear()); else memoria.cache.clear();
}

export async function agregarOp(op: OpCola): Promise<void> {
    const db = await abrir();
    if (db) await pedir(db, "cola", "readwrite", (s) => s.put(op)); else memoria.cola.set(op.id, op);
}
export const actualizarOp = agregarOp;
export async function quitarOp(id: string): Promise<void> {
    const db = await abrir();
    if (db) await pedir(db, "cola", "readwrite", (s) => s.delete(id)); else memoria.cola.delete(id);
}
export async function listarOps(usuario?: string): Promise<OpCola[]> {
    const db = await abrir();
    const todo = db ? ((await pedir<OpCola[]>(db, "cola", "readonly", (s) => s.getAll())) ?? []) : [...memoria.cola.values()];
    return todo.filter((o) => !usuario || o.usuario === usuario).sort((a, b) => a.creadaEn.localeCompare(b.creadaEn) || a.id.localeCompare(b.id));
}

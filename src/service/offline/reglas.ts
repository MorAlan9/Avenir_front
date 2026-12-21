// Reglas puras (sin red ni base local) del modo sin conexión. Están aparte para poder probarlas con tests unitarios.

export type MetodoEscritura = "post" | "put" | "patch" | "delete";

/** Cuerpo guardado de una operación: JSON, o un formulario con archivos (los archivos se guardan como Blob). */
export type CuerpoGuardado =
    | { tipo: "json"; valor: unknown }
    | { tipo: "form"; campos: { nombre: string; valor: string | Blob; archivo?: string }[] }
    | null;

export interface OpCola {
    id: string;
    usuario: string;
    metodo: MetodoEscritura;
    /** Ruta relativa a la API, con su query si la tenía (ej. "/empresas/5"). */
    url: string;
    cuerpo: CuerpoGuardado;
    /** Clave de idempotencia: el servidor no aplica dos veces la misma, aunque se reenvíe. */
    clave: string;
    creadaEn: string;
    estado: "pendiente" | "rechazada";
    error?: string;
    /** Id negativo inventado para mostrar el registro creado mientras no hay conexión. */
    idTemporal?: number;
    etiqueta: string;
    intentos: number;
}

/** Pedidos que NUNCA se guardan para después (necesitan al servidor en el momento o tienen su propia cola). */
const NO_ENCOLABLES = [/^\/usuarios\/login/, /^\/presencia\//, /^\/asistencia\/(ingreso|egreso)/, /^\/public\//, /^\/ping/];
/** Lecturas que nunca se guardan en la memoria del dispositivo (son "en vivo"). */
const NO_CACHEABLES = [/^\/presencia/, /^\/ping/, /^\/usuarios\/login/];

export const rutaDe = (url: string): string => {
    let ruta = (url || "").split("?")[0].split("#")[0];
    ruta = ruta.replace(/^https?:\/\/[^/]+/i, "");
    const i = ruta.indexOf("/api/");
    if (i >= 0) ruta = ruta.slice(i + 4);
    return ruta.startsWith("/") ? ruta : "/" + ruta;
};

export const esEncolable = (metodo: string, url: string): metodo is MetodoEscritura =>
    ["post", "put", "patch", "delete"].includes(metodo.toLowerCase()) && !NO_ENCOLABLES.some((r) => r.test(rutaDe(url)));

export const esCacheable = (url: string): boolean => !NO_CACHEABLES.some((r) => r.test(rutaDe(url)));

const MODULOS: Record<string, string> = {
    empresas: "Empresa", usuarios: "Usuario", roles: "Rol", horas: "Horas", insumos: "Insumo", viaticos: "Viático", relevamientos: "Relevamiento",
    incidentes: "Accidente/incidente", vencimientos: "Vencimiento", capacitaciones: "Capacitación", epp: "Entrega de EPP", mediciones: "Medición",
    auditorias: "Auditoría", emergencias: "Plan de emergencia", tareas: "Tarea", documentos: "Documento", eventos: "Cronograma", iper: "IPER", ats: "ATS",
    "categoria-insumo": "Categoría de insumo", "categoria-riesgo": "Categoría de riesgo", "causa-riesgo": "Causa de riesgo", estado: "Estado",
    "probabilidad-prioridad": "Probabilidad/prioridad", "tipo-riesgo": "Tipo de riesgo", asistencia: "Fichaje",
};

/** Descripción legible de una operación para mostrar en la lista de pendientes. */
export function describir(metodo: string, url: string): string {
    const segs = rutaDe(url).split("/").filter(Boolean);
    const modulo = MODULOS[segs[0]] ?? segs[0] ?? "Dato";
    const resto = segs.slice(1).filter((s) => !/^-?\d+$/.test(s));
    const detalle = resto.length ? ` (${resto.join(" ")})` : "";
    const verbo = { post: "Crear", put: "Modificar", patch: "Cambiar", delete: "Eliminar" }[metodo.toLowerCase() as MetodoEscritura] ?? "Enviar";
    return `${verbo} ${modulo.toLowerCase()}${detalle}`;
}

// ---------- ids temporales ----------
let contadorTemporal = 0;
/** Id negativo y único, para no confundirlo con uno real. */
export const nuevoIdTemporal = (): number => -(Date.now() % 1_000_000_000) * 100 - (++contadorTemporal % 100) - 1;
export const esIdTemporal = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n < -99;

/** Reemplaza un id temporal por el real en un texto (URL o JSON). */
export function reemplazarId(texto: string, temporal: number, real: number): string {
    const re = new RegExp(`(?<![\\d.\\w])${String(temporal).replace("-", "\\-")}(?![\\d.])`, "g");
    return texto.replace(re, String(real));
}

/** Id temporal que todavía aparece en un texto (señal de que depende de algo que no se pudo enviar). */
export function idTemporalPendiente(texto: string): number | null {
    const m = texto.match(/(?<![\d.\w])-\d{3,}(?![\d.])/g);
    if (!m) return null;
    const candidato = Number(m[0]);
    return esIdTemporal(candidato) ? candidato : null;
}

/** Id "real" de lo que respondió el servidor al crear algo: el primer campo numérico idXxx / id. */
export function extraerIdReal(data: any): number | null {
    if (!data || typeof data !== "object") return null;
    const claves = Object.keys(data);
    const k = claves.find((c) => /^id[A-Z]/.test(c) && typeof data[c] === "number") ?? claves.find((c) => c === "id" && typeof data[c] === "number");
    return k ? (data[k] as number) : null;
}

// ---------- reflejo inmediato en las listas guardadas ----------
const singular = (s: string) => s.replace(/ies$/, "y").replace(/(es|s)$/, "");
export function campoIdProbable(ruta: string, lista: any[]): string {
    const ejemplo = lista.find((x) => x && typeof x === "object");
    if (ejemplo) {
        const k = Object.keys(ejemplo).find((c) => /^id[A-Z]/.test(c) && typeof ejemplo[c] === "number") ?? (typeof ejemplo.id === "number" ? "id" : null);
        if (k) return k;
    }
    const ultimo = ruta.split("/").filter(Boolean).pop() ?? "";
    const base = singular(ultimo).replace(/(^|-)(\w)/g, (_m, _a, c) => c.toUpperCase());
    return base ? `id${base}` : "id";
}

/** Valor "vacío" del mismo tipo que el de ejemplo (lista vacía, objeto con sus campos vacíos, texto vacío, 0, false). */
function vaciarComo(ejemplo: any): any {
    if (Array.isArray(ejemplo)) return [];
    if (ejemplo && typeof ejemplo === "object") return Object.fromEntries(Object.entries(ejemplo).map(([k, v]) => [k, vaciarComo(v)]));
    if (typeof ejemplo === "string") return "";
    if (typeof ejemplo === "number") return 0;
    if (typeof ejemplo === "boolean") return false;
    return null;
}

/** Completa un registro cargado sin conexión con los campos que los demás registros de la lista sí tienen, para que la pantalla no falle por un campo ausente. */
export function completarComo(plantilla: Record<string, any>, propio: Record<string, any>): Record<string, any> {
    const r: Record<string, any> = { ...propio };
    for (const [k, v] of Object.entries(plantilla)) {
        if (!(k in r) || r[k] === undefined || (r[k] === null && v !== null)) r[k] = vaciarComo(v);
        else if (v && typeof v === "object" && !Array.isArray(v) && r[k] && typeof r[k] === "object" && !Array.isArray(r[k])) r[k] = completarComo(v, r[k]);
        else if (Array.isArray(v) && !Array.isArray(r[k])) r[k] = [];
    }
    return r;
}

export interface CambioLocal { metodo: MetodoEscritura; ruta: string; cuerpo: any; idTemporal?: number }

/** Parte "/empresas/5" en la colección "/empresas" y el id 5; null si la ruta no termina en un id. */
export function separarId(ruta: string): { coleccion: string; id: number } | null {
    const m = ruta.match(/^(.*)\/(-?\d+)$/);
    return m ? { coleccion: m[1] || "/", id: Number(m[2]) } : null;
}

/**
 * Devuelve cómo queda una lectura guardada (`rutaLectura`) después de aplicarle un cambio hecho sin conexión,
 * o null si el cambio no la afecta. Así el registro recién cargado se ve en la lista aunque no haya red.
 */
export function aplicarCambioALectura(rutaLectura: string, datos: any, c: CambioLocal): any | null {
    const pId = separarId(c.ruta);
    if (c.metodo === "post" && !pId && rutaLectura === c.ruta && Array.isArray(datos)) {
        // Sin un registro de ejemplo no se sabe qué campos espera la pantalla (listas, objetos anidados): se prefiere no mostrarlo
        // hasta que se envíe antes que arriesgar que la pantalla falle por un campo que falta.
        const plantilla = datos.find((x) => x && typeof x === "object" && !Array.isArray(x));
        if (!plantilla) return null;
        const campo = campoIdProbable(c.ruta, datos);
        const propio = { ...(c.cuerpo && typeof c.cuerpo === "object" ? c.cuerpo : {}), [campo]: c.idTemporal, _pendiente: true };
        return [...datos, completarComo(plantilla, propio)];
    }
    if (!pId) return null;
    if (c.metodo === "delete" && rutaLectura === pId.coleccion && Array.isArray(datos)) {
        const campo = campoIdProbable(pId.coleccion, datos);
        return datos.filter((x) => x?.[campo] !== pId.id);
    }
    if (c.metodo === "put" && c.cuerpo && typeof c.cuerpo === "object") {
        if (rutaLectura === pId.coleccion && Array.isArray(datos)) {
            const campo = campoIdProbable(pId.coleccion, datos);
            return datos.map((x) => (x?.[campo] === pId.id ? { ...x, ...c.cuerpo, [campo]: pId.id, _pendiente: true } : x));
        }
        if (rutaLectura === c.ruta && datos && typeof datos === "object" && !Array.isArray(datos)) return { ...datos, ...c.cuerpo, _pendiente: true };
    }
    return null;
}

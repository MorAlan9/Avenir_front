// Hace que toda la web funcione sin conexión, sin tocar cada pantalla:
//  · LECTURAS (GET): se guardan en el dispositivo; sin señal (o si el servidor no responde) se muestra lo último que se vio.
//  · ESCRITURAS (POST/PUT/PATCH/DELETE): sin señal se guardan en una cola del dispositivo y la pantalla las toma como guardadas
//    (con el registro ya visible en la lista); al volver la señal se envían en orden (ver sincronizador.ts).
//  · Antirrebote: un doble clic en "Guardar" no manda el mismo pedido dos veces.
import axios, { AxiosError, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { actualizarOp as _a, agregarOp, guardarCache, leerCache, listarCache, listarOps } from "./almacen";
import { aplicarCambioALectura, campoIdProbable, describir, esCacheable, esEncolable, nuevoIdTemporal, rutaDe, type CuerpoGuardado, type MetodoEscritura, type OpCola } from "./reglas";

void _a;
export const CABECERA_REENVIO = "X-Reenvio-Sin-Conexion";
export const CABECERA_CLAVE = "Idempotency-Key";
export const EVENTO_COLA = "avenir:cola";
export const EVENTO_GUARDADO_LOCAL = "avenir:guardado-local";
const MAX_BYTES_CACHE = 3_000_000;

export const usuarioActual = (): string => (localStorage.getItem("email") || "").trim().toLowerCase();
export const avisarCambioCola = () => window.dispatchEvent(new CustomEvent(EVENTO_COLA));

const uuid = (): string => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);
const esRed = (e: unknown): boolean => axios.isAxiosError(e) && !e.response && e.code !== "ERR_CANCELED";
const errorRed = (config: InternalAxiosRequestConfig) => new AxiosError("Network Error", "ERR_NETWORK", config, {});

function respuesta(config: InternalAxiosRequestConfig, data: unknown, status: number, extra: Record<string, string>): AxiosResponse {
    return { data, status, statusText: status === 200 ? "OK" : "Guardado en el dispositivo", headers: extra, config, request: {} } as AxiosResponse;
}

function serializar(data: unknown): CuerpoGuardado {
    if (data == null || data === "") return null;
    if (typeof FormData !== "undefined" && data instanceof FormData) {
        const campos: { nombre: string; valor: string | Blob; archivo?: string }[] = [];
        data.forEach((valor, nombre) => {
            if (typeof valor === "string") campos.push({ nombre, valor });
            else campos.push({ nombre, valor: valor as Blob, archivo: (valor as File).name });
        });
        return { tipo: "form", campos };
    }
    if (typeof data === "string") { try { return { tipo: "json", valor: JSON.parse(data) }; } catch { return { tipo: "json", valor: data }; } }
    return { tipo: "json", valor: data };
}

/** Cuerpo como objeto simple (solo para reflejarlo en las listas guardadas). */
function comoObjeto(c: CuerpoGuardado): Record<string, unknown> {
    if (!c) return {};
    if (c.tipo === "json") return c.valor && typeof c.valor === "object" ? (c.valor as Record<string, unknown>) : {};
    const o: Record<string, unknown> = {};
    for (const f of c.campos) {
        if (typeof f.valor !== "string") continue;
        try { o[f.nombre] = JSON.parse(f.valor); } catch { o[f.nombre] = f.valor; }
    }
    return o;
}

export function instalarModoSinConexion(api: AxiosInstance) {
    const original = axios.getAdapter(api.defaults.adapter ?? ["xhr", "http", "fetch"]);

    // Cada escritura lleva una clave única: si hay que reenviarla, el servidor reconoce que es la misma y no la duplica.
    api.interceptors.request.use((config) => {
        const m = (config.method ?? "get").toLowerCase();
        if (m !== "get" && !config.headers.get(CABECERA_CLAVE)) config.headers.set(CABECERA_CLAVE, uuid());
        return config;
    });

    // ---- antirrebote ----
    const enVuelo = new Map<string, Promise<AxiosResponse>>();
    const huella = (c: InternalAxiosRequestConfig): string => {
        let cuerpo: string;
        if (typeof FormData !== "undefined" && c.data instanceof FormData) {
            cuerpo = [...c.data.entries()].map(([k, v]) => `${k}=${typeof v === "string" ? v : `${(v as File).name}:${(v as File).size}`}`).join("&");
        } else cuerpo = typeof c.data === "string" ? c.data : JSON.stringify(c.data ?? "");
        return `${c.method}|${c.baseURL ?? ""}${c.url}|${cuerpo}`;
    };
    const conAntiRebote = (c: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
        if (!/^(post|put|patch)$/i.test(c.method ?? "")) return original(c) as Promise<AxiosResponse>;
        const k = huella(c);
        const previo = enVuelo.get(k);
        if (previo) return previo;
        const nuevo = original(c) as Promise<AxiosResponse>;
        enVuelo.set(k, nuevo);
        const liberar = () => setTimeout(() => enVuelo.delete(k), 1000);
        nuevo.then(liberar, liberar);
        return nuevo;
    };

    const urlRelativa = (c: InternalAxiosRequestConfig): string => {
        const completa = api.getUri(c);
        const base = c.baseURL ?? "";
        return base && completa.startsWith(base) ? completa.slice(base.length) : completa;
    };

    async function leer(c: InternalAxiosRequestConfig, usuario: string): Promise<AxiosResponse> {
        const url = urlRelativa(c);
        const cacheable = esCacheable(url);
        const clave = `${usuario}|${api.getUri(c)}`;
        const desdeCache = async (): Promise<AxiosResponse | null> => {
            const e = cacheable ? await leerCache(clave) : undefined;
            return e ? respuesta(c, e.datos, 200, { "x-desde-cache": "1", "x-guardado-en": String(e.guardadoEn) }) : null;
        };
        if (!navigator.onLine) {
            const e = await desdeCache();
            if (e) return e;
            throw errorRed(c);
        }
        try {
            const r = await original(c);
            if (cacheable && r.status === 200 && r.data) {
                // Un adaptador devuelve el cuerpo todavía como texto (axios lo convierte a objeto después): se guarda ya convertido.
                try {
                    const datos = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
                    if (datos && typeof datos === "object" && JSON.stringify(datos).length < MAX_BYTES_CACHE) {
                        await guardarCache({ clave, usuario, ruta: rutaDe(url), url: api.getUri(c), datos, guardadoEn: Date.now() });
                    }
                } catch (err) { console.warn("avenir-offline: no se pudo guardar la lectura", err); }
            }
            return r;
        } catch (e) {
            if (esRed(e)) { const d = await desdeCache(); if (d) return d; }
            throw e;
        }
    }

    async function encolar(c: InternalAxiosRequestConfig, usuario: string, metodo: MetodoEscritura): Promise<AxiosResponse> {
        const url = urlRelativa(c);
        const cuerpo = serializar(c.data);
        const op: OpCola = {
            id: uuid(), usuario, metodo, url, cuerpo,
            clave: String(c.headers.get(CABECERA_CLAVE) ?? uuid()),
            creadaEn: new Date().toISOString(), estado: "pendiente",
            idTemporal: metodo === "post" ? nuevoIdTemporal() : undefined,
            etiqueta: describir(metodo, url), intentos: 0,
        };
        await agregarOp(op);

        // Reflejo inmediato: el registro aparece en las listas ya guardadas (marcado como pendiente).
        const cambio = { metodo, ruta: rutaDe(url), cuerpo: comoObjeto(cuerpo), idTemporal: op.idTemporal };
        let lista: unknown[] = [];
        for (const e of await listarCache(usuario)) {
            if (metodo === "post" && e.ruta === cambio.ruta && Array.isArray(e.datos)) lista = e.datos;
            const nuevo = aplicarCambioALectura(e.ruta, e.datos, cambio);
            if (nuevo !== null) await guardarCache({ ...e, datos: nuevo });
        }
        const campo = campoIdProbable(cambio.ruta, lista);
        const datos = { ...cambio.cuerpo, ...(op.idTemporal !== undefined ? { [campo]: op.idTemporal } : {}), _pendiente: true };

        avisarCambioCola();
        window.dispatchEvent(new CustomEvent(EVENTO_GUARDADO_LOCAL, { detail: { etiqueta: op.etiqueta } }));
        return respuesta(c, datos, metodo === "post" ? 201 : 200, { "x-pendiente": "1" });
    }

    async function escribir(c: InternalAxiosRequestConfig, usuario: string, metodo: MetodoEscritura): Promise<AxiosResponse> {
        const hayAtrasados = (await listarOps(usuario)).some((o) => o.estado === "pendiente");
        if (navigator.onLine && !hayAtrasados) {
            try { return await conAntiRebote(c); } catch (e) { if (!esRed(e)) throw e; }
        }
        const r = await encolar(c, usuario, metodo);
        if (navigator.onLine) void import("./sincronizador").then((m) => m.sincronizarCola());
        return r;
    }

    api.defaults.adapter = (c: InternalAxiosRequestConfig) => {
        const metodo = (c.method ?? "get").toLowerCase();
        const usuario = usuarioActual();
        if (c.headers.get(CABECERA_REENVIO) || !usuario) return conAntiRebote(c);
        if (metodo === "get") return leer(c, usuario);
        if (!esEncolable(metodo, c.url ?? "")) return conAntiRebote(c);
        return escribir(c, usuario, metodo);
    };
}

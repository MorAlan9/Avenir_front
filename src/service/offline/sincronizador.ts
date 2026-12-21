// Envía al servidor, en el orden en que se hicieron, los cambios guardados sin conexión.
import api, { API_BASE_URL } from "../api";
import { actualizarOp, borrarCache, listarCache, listarOps, quitarOp } from "./almacen";
import { CABECERA_CLAVE, CABECERA_REENVIO, EVENTO_COLA, avisarCambioCola, usuarioActual } from "./adaptador";
import { extraerIdReal, idTemporalPendiente, reemplazarId, type OpCola } from "./reglas";

export const EVENTO_SINCRONIZADO = "avenir:sincronizado";
const CLAVE_MAPA = "avenir_mapa_ids_temporales";
const MAX_INTENTOS_SERVIDOR = 3;
let enCurso: Promise<void> | null = null;

const leerMapa = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(CLAVE_MAPA) || "{}"); } catch { return {}; } };
const guardarMapa = (m: Record<string, number>) => { try { localStorage.setItem(CLAVE_MAPA, JSON.stringify(m)); } catch { /* sin espacio */ } };

function mensajeDe(err: any): string {
    const d = err?.response?.data;
    if (typeof d === "string" && d.trim()) return d.slice(0, 300);
    if (d?.message) return String(d.message).slice(0, 300);
    if (d?.error) return String(d.error).slice(0, 300);
    return `El servidor rechazó el cambio (código ${err?.response?.status ?? "?"}).`;
}

function armarDatos(op: OpCola, mapa: Record<string, number>): { url: string; data: unknown; texto: string } {
    let url = op.url;
    let texto = "";
    let data: unknown = undefined;
    if (op.cuerpo?.tipo === "json") {
        texto = typeof op.cuerpo.valor === "string" ? op.cuerpo.valor : JSON.stringify(op.cuerpo.valor);
        for (const [t, r] of Object.entries(mapa)) texto = reemplazarId(texto, Number(t), r);
        data = typeof op.cuerpo.valor === "string" ? texto : JSON.parse(texto);
    } else if (op.cuerpo?.tipo === "form") {
        const f = new FormData();
        for (const c of op.cuerpo.campos) {
            let v = c.valor;
            if (typeof v === "string") for (const [t, r] of Object.entries(mapa)) v = reemplazarId(v, Number(t), r);
            if (typeof v === "string") f.append(c.nombre, v); else f.append(c.nombre, v, c.archivo || "archivo");
            if (typeof v === "string") texto += v;
        }
        data = f;
    }
    for (const [t, r] of Object.entries(mapa)) url = reemplazarId(url, Number(t), r);
    return { url, data, texto };
}

async function procesar(): Promise<void> {
    const usuario = usuarioActual();
    if (!usuario || !navigator.onLine) return;
    const pendientes = (await listarOps(usuario)).filter((o) => o.estado === "pendiente");
    if (pendientes.length === 0) return;
    const mapa = leerMapa();
    let aplicadas = 0;

    for (const op of pendientes) {
        const { url, data, texto } = armarDatos(op, mapa);
        const huerfano = idTemporalPendiente(url + " " + texto);
        if (huerfano !== null) {
            await actualizarOp({ ...op, estado: "rechazada", error: "Depende de un registro creado sin conexión que el servidor no aceptó." });
            continue;
        }
        try {
            const headers: Record<string, string> = { [CABECERA_CLAVE]: op.clave, [CABECERA_REENVIO]: "1", "X-Hora-Dispositivo": op.creadaEn };
            const r = await api.request({ method: op.metodo, url, data, headers });
            if (op.idTemporal !== undefined) {
                const real = extraerIdReal(r.data);
                if (real !== null) { mapa[String(op.idTemporal)] = real; guardarMapa(mapa); }
            }
            await quitarOp(op.id);
            aplicadas++;
        } catch (e: any) {
            const status = e?.response?.status;
            if (!e?.response) break;                                   // sin señal: se intenta de nuevo después
            if (status === 401) break;                                 // sesión vencida: se reintenta cuando vuelva a entrar
            if (status >= 500 || status === 408 || status === 429) {   // el servidor falló o está ocupado: se reintenta unas veces
                const intentos = op.intentos + 1;
                if (intentos >= MAX_INTENTOS_SERVIDOR) {
                    // Un cambio que hace fallar al servidor una y otra vez no puede trabar todo lo que viene detrás: pasa a "rechazado" para que la persona lo vea.
                    await actualizarOp({ ...op, intentos, estado: "rechazada", error: `El servidor no pudo procesarlo después de ${intentos} intentos (código ${status}). Revisá los datos o avisá al administrador.` });
                    continue;
                }
                await actualizarOp({ ...op, intentos, error: `El servidor no pudo procesarlo todavía (código ${status}); se reintenta.` });
                break;
            }
            await actualizarOp({ ...op, estado: "rechazada", error: mensajeDe(e) });   // 400/403/404/409/413...: el dato no sirve; se muestra para que la persona decida
        }
    }

    // Lo leído antes quedó viejo (tiene ids temporales): se descarta para que la próxima lectura traiga lo real.
    for (const e of await listarCache(usuario)) await borrarCache(e.clave);
    avisarCambioCola();
    if (aplicadas > 0) window.dispatchEvent(new CustomEvent(EVENTO_SINCRONIZADO, { detail: { aplicadas } }));
}

/** Un solo envío a la vez. Nunca lanza error. */
export function sincronizarCola(): Promise<void> {
    if (enCurso) return enCurso;
    enCurso = procesar().catch(() => undefined).finally(() => { enCurso = null; });
    return enCurso;
}

export async function descartarOp(id: string): Promise<void> { await quitarOp(id); avisarCambioCola(); }
export async function reintentarOp(op: OpCola): Promise<void> { await actualizarOp({ ...op, estado: "pendiente", error: undefined, intentos: 0 }); avisarCambioCola(); void sincronizarCola(); }
export async function listarPendientes(): Promise<OpCola[]> { const u = usuarioActual(); return u ? listarOps(u) : []; }

export { EVENTO_COLA, API_BASE_URL };

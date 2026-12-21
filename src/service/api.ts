import axios from "axios";
import { limpiarSesionConservandoPendientes } from "./offlineQueue";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://192.168.1.3:8082/api";

const api = axios.create({
    baseURL: API_BASE_URL,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token && token !== "undefined" && token !== "null") {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// --- Antirrebote: un doble o triple clic en "Guardar" manda el mismo pedido varias veces y crea registros duplicados.
// Si llega un pedido de escritura idéntico mientras el anterior sigue en curso (o terminó hace menos de 1 s), se reutiliza su resultado.
const adaptadorOriginal = axios.getAdapter(api.defaults.adapter ?? ["xhr", "http", "fetch"]);
const enVuelo = new Map<string, Promise<any>>();
function huella(config: any): string {
    let cuerpo = "";
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
        cuerpo = [...config.data.entries()].map(([k, v]) => k + "=" + (typeof v === "string" ? v : `${(v as File).name}:${(v as File).size}`)).join("&");
    } else {
        cuerpo = typeof config.data === "string" ? config.data : JSON.stringify(config.data ?? "");
    }
    return `${config.method}|${config.baseURL ?? ""}${config.url}|${cuerpo}`;
}
api.defaults.adapter = (config) => {
    if (!/^(post|put|patch)$/i.test(config.method ?? "")) return adaptadorOriginal(config);
    const clave = huella(config);
    const previo = enVuelo.get(clave);
    if (previo) return previo;
    const nuevo = adaptadorOriginal(config);
    enVuelo.set(clave, nuevo);
    const liberar = () => setTimeout(() => enVuelo.delete(clave), 1000);
    nuevo.then(liberar, liberar);
    return nuevo;
};

// --- Sesión vencida o token inválido: el servidor responde 401. Se cierra la sesión (sin perder los fichajes sin enviar) y se vuelve al login.
api.interceptors.response.use(
    (respuesta) => respuesta,
    (error) => {
        const url: string = error?.config?.url ?? "";
        if (error?.response?.status === 401 && !url.includes("/usuarios/login") && !window.location.pathname.startsWith("/login")) {
            limpiarSesionConservandoPendientes();
            window.location.replace("/login");
        }
        return Promise.reject(error);
    }
);

export default api;

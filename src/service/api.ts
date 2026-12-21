import axios from "axios";
import { limpiarSesionConservandoPendientes } from "./offlineQueue";
import { instalarModoSinConexion } from "./offline/adaptador";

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

// --- Modo sin conexión (lecturas guardadas, escrituras en cola) y antirrebote de envíos repetidos: ver service/offline/adaptador.ts
instalarModoSinConexion(api);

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

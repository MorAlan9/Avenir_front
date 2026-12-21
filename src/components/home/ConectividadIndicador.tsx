import React, { useState, useEffect, useCallback } from "react";
import { Wifi, WifiOff, RefreshCw, AlertTriangle, X } from "lucide-react";
import { obtenerPendientes } from "../../service/offlineQueue";
import { sincronizarFichajesPendientes } from "../../service/sincronizarFichajes";
import { descartarOp, listarPendientes, reintentarOp, sincronizarCola } from "../../service/offline/sincronizador";
import { EVENTO_COLA } from "../../service/offline/adaptador";
import type { OpCola } from "../../service/offline/reglas";

const ConectividadIndicador: React.FC = () => {
    const [enLinea, setEnLinea] = useState(navigator.onLine);
    const [fichajes, setFichajes] = useState(() => obtenerPendientes().length);
    const [cola, setCola] = useState<OpCola[]>([]);
    const [abierto, setAbierto] = useState(false);

    const refrescar = useCallback(async () => {
        setFichajes(obtenerPendientes().length);
        setCola(await listarPendientes());
    }, []);

    const sincronizarTodo = useCallback(async () => {
        await sincronizarFichajesPendientes();
        await sincronizarCola();
        await refrescar();
    }, [refrescar]);

    useEffect(() => {
        void refrescar();
        if (navigator.onLine) void sincronizarTodo();
        // Al volver la señal se envía todo lo guardado, esté la persona en la pantalla que esté.
        const alConectar = () => { setEnLinea(true); void sincronizarTodo(); };
        const alDesconectar = () => setEnLinea(false);
        window.addEventListener("online", alConectar);
        window.addEventListener("offline", alDesconectar);
        window.addEventListener(EVENTO_COLA, refrescar);
        const intervalo = setInterval(() => { void refrescar(); if (navigator.onLine) void sincronizarTodo(); }, 15000);
        return () => {
            window.removeEventListener("online", alConectar);
            window.removeEventListener("offline", alDesconectar);
            window.removeEventListener(EVENTO_COLA, refrescar);
            clearInterval(intervalo);
        };
    }, [refrescar, sincronizarTodo]);

    const pendientesCola = cola.filter((o) => o.estado === "pendiente");
    const rechazadas = cola.filter((o) => o.estado === "rechazada");
    const pendientes = fichajes + pendientesCola.length;

    const panel = abierto && (
        <div role="dialog" aria-label="Cambios pendientes de enviar" data-testid="panel-pendientes" style={{ position: "fixed", top: "70px", right: "16px", zIndex: 9999, width: "min(420px, calc(100vw - 32px))", maxHeight: "70vh", overflow: "auto", background: "#fff", color: "#0F172A", border: "1px solid #CBD5E1", borderRadius: "12px", boxShadow: "0 12px 32px rgba(0,0,0,.25)", padding: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong>Cambios guardados en este dispositivo</strong>
                <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>
            {fichajes === 0 && cola.length === 0 && <p style={{ fontSize: "0.85rem", margin: 0 }}>No hay nada pendiente. Todo está enviado.</p>}
            {fichajes > 0 && <p style={{ fontSize: "0.85rem", margin: "0 0 8px" }}>{fichajes} fichaje(s) de ingreso/egreso esperando señal.</p>}
            {cola.map((o) => (
                <div key={o.id} data-estado={o.estado} style={{ borderTop: "1px solid #E2E8F0", padding: "8px 0", fontSize: "0.83rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                        <span><strong>{o.etiqueta}</strong><br /><span style={{ color: "#64748B" }}>{new Date(o.creadaEn).toLocaleString()}</span></span>
                        <span style={{ color: o.estado === "rechazada" ? "#B91C1C" : "#B45309", fontWeight: 700, whiteSpace: "nowrap" }}>{o.estado === "rechazada" ? "Rechazado" : "Pendiente"}</span>
                    </div>
                    {o.error && <div style={{ color: "#B91C1C", marginTop: "4px" }}>{o.error}</div>}
                    <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                        {o.estado === "rechazada" && <button type="button" onClick={() => void reintentarOp(o)} style={{ fontSize: "0.78rem" }}>Reintentar</button>}
                        {o.estado === "rechazada" && <button type="button" onClick={() => void descartarOp(o.id)} style={{ fontSize: "0.78rem" }}>Descartar</button>}
                    </div>
                </div>
            ))}
            {enLinea && pendientes > 0 && <button type="button" onClick={() => void sincronizarTodo()} style={{ marginTop: "8px" }}>Enviar ahora</button>}
        </div>
    );

    const estilo = (fondo: string, color: string): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: "6px", backgroundColor: fondo, color, border: "none", borderRadius: "999px", padding: "4px 10px", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" });

    let insignia: React.ReactNode;
    if (enLinea && pendientes === 0 && rechazadas.length === 0) {
        insignia = <span title="Conectado" style={{ display: "flex", alignItems: "center", gap: "6px", color: "#6EE7B7", fontSize: "0.78rem", fontWeight: 700 }}><Wifi size={15} /></span>;
    } else if (!enLinea) {
        insignia = (
            <button type="button" data-testid="insignia-conexion" onClick={() => setAbierto((a) => !a)} title="Sin conexión: los cambios se guardan en este dispositivo" style={estilo("rgba(220,38,38,0.18)", "#FCA5A5")}>
                <WifiOff size={14} /> Sin conexión{pendientes > 0 ? ` · ${pendientes} pendiente${pendientes > 1 ? "s" : ""}` : ""}
            </button>
        );
    } else if (rechazadas.length > 0 && pendientes === 0) {
        insignia = (
            <button type="button" data-testid="insignia-conexion" onClick={() => setAbierto((a) => !a)} title="Hay cambios que el servidor no aceptó" style={estilo("rgba(220,38,38,0.18)", "#FCA5A5")}>
                <AlertTriangle size={14} /> {rechazadas.length} rechazado{rechazadas.length > 1 ? "s" : ""}
            </button>
        );
    } else {
        insignia = (
            <button type="button" data-testid="insignia-conexion" onClick={() => setAbierto((a) => !a)} title="Sincronizando cambios guardados localmente" style={estilo("rgba(245,158,11,0.15)", "#FCD34D")}>
                <RefreshCw size={14} className="icon-spin-hover" /> Sincronizando {pendientes}
            </button>
        );
    }

    return <>{insignia}{panel}</>;
};

export default ConectividadIndicador;

import React, { useState, useEffect, useRef } from "react";
import { Wifi, WifiOff, Monitor, Smartphone, AlertTriangle, Users, MapPin } from "lucide-react";
import api from "../../service/api";

const obtenerHeaders = () => {
    const token = localStorage.getItem("token");
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

interface Presencia {
    idUsuario: number;
    usuario: { nombre: string; apellido: string; email: string };
    ultimoHeartbeat: string;
    /** Lo calcula el SERVIDOR con su propio reloj (el navegador puede tener otra hora o zona horaria). */
    enLinea: boolean;
    segundosSinSenal: number;
    plataforma?: string;
    latitud?: number;
    longitud?: number;
    direccionAproximada?: string;
    ubicacionActualizadaEn?: string;
}

interface Props {
    darkMode?: boolean;
}

const iconoPlataforma = (plataforma?: string) => {
    if (plataforma === "iPhone" || plataforma === "Android") return <Smartphone size={14} />;
    return <Monitor size={14} />;
};

const formatearTranscurrido = (segundos: number) => {
    if (segundos < 60) return `hace ${segundos}s`;
    const minutos = Math.floor(segundos / 60);
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    return `hace ${horas}h`;
};

const PanelPresenciaComponent: React.FC<Props> = ({ darkMode = false }) => {
    const [lista, setLista] = useState<Presencia[]>([]);
    const [alertas, setAlertas] = useState<string[]>([]);
    const enLineaAnterior = useRef<Set<number> | null>(null);

    const c = {
        bgSuave: darkMode ? "#0D1117" : "#F8FAFC",
        bgTarjeta: darkMode ? "#161B22" : "#FFFFFF",
        borde: darkMode ? "#30363D" : "#E2E8F0",
        texto: darkMode ? "#F0F6FC" : "#0F172A",
        textoSecundario: darkMode ? "#8B949E" : "#64748B",
    };

    const cargar = async () => {
        try {
            const res = await api.get("/presencia", obtenerHeaders());
            const datos: Presencia[] = Array.isArray(res.data) ? res.data : [];

            const enLineaAhora = new Set(datos.filter((p) => p.enLinea).map((p) => p.idUsuario));
            const nombreDe = (id: number) => {
                const persona = datos.find((p) => p.idUsuario === id);
                return persona ? `${persona.usuario.nombre} ${persona.usuario.apellido}` : null;
            };

            // La primera carga no genera avisos: solo los cambios que ocurren mientras se mira el panel.
            const anterior = enLineaAnterior.current;
            if (anterior) {
                const nuevasAlertas: string[] = [];
                anterior.forEach((id) => {
                    if (!enLineaAhora.has(id)) { const n = nombreDe(id); if (n) nuevasAlertas.push(`${n} se desconectó`); }
                });
                enLineaAhora.forEach((id) => {
                    if (!anterior.has(id)) { const n = nombreDe(id); if (n) nuevasAlertas.push(`${n} volvió a conectarse`); }
                });
                if (nuevasAlertas.length > 0) setAlertas((prev) => [...nuevasAlertas, ...prev].slice(0, 6));
            }

            enLineaAnterior.current = enLineaAhora;
            setLista(datos);
        } catch (err) {
            console.error("Error al cargar presencia", err);
        }
    };

    useEffect(() => {
        cargar();
        const intervalo = setInterval(cargar, 10000);
        return () => clearInterval(intervalo);

    }, []);

    const enLinea = lista.filter((p) => p.enLinea);
    const sinConexion = lista.filter((p) => !p.enLinea);

    const grilla: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" };
    const tarjeta = (p: Presencia, online: boolean) => {
        const segundos = p.segundosSinSenal;
        return (
                        <div key={p.idUsuario} style={{ backgroundColor: c.bgTarjeta, border: `1px solid ${c.borde}`, borderRadius: "10px", padding: "12px 14px", display: "flex", alignItems: "center", gap: "10px" }}>
                            {online ? <Wifi size={18} color="#059669" /> : <WifiOff size={18} color="#DC2626" />}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <strong style={{ display: "block", fontSize: "0.88rem", color: c.texto }}>
                                    {p.usuario.nombre} {p.usuario.apellido}
                                </strong>
                                <span style={{ fontSize: "0.75rem", color: c.textoSecundario, display: "flex", alignItems: "center", gap: "4px" }}>
                                    {iconoPlataforma(p.plataforma)} {online ? "En línea" : `Desconectado ${formatearTranscurrido(segundos)}`}
                                </span>
                                {!online && p.direccionAproximada && (
                                    <span style={{ fontSize: "0.72rem", color: "#DC2626", display: "flex", alignItems: "flex-start", gap: "4px", marginTop: "3px" }}>
                                        <MapPin size={12} style={{ flexShrink: 0, marginTop: "2px" }} />
                                        <span>
                                            Última ubicación: {p.direccionAproximada}
                                            {p.latitud && p.longitud && (
                                                <span style={{ color: c.textoSecundario }}> ({p.latitud.toFixed(5)}, {p.longitud.toFixed(5)})</span>
                                            )}
                                        </span>
                                    </span>
                                )}
                            </div>
                        </div>
        );
    };

    return (
        <div className="roles-card">
            <h2 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Users size={22} color="#059669" /> Usuarios Conectados
            </h2>
            <p style={{ color: c.textoSecundario, fontSize: "0.85rem", margin: "0 0 16px 0" }}>
                Se actualiza solo cada 10 segundos. Quién está en línea lo decide el servidor (con su propio reloj) según el último aviso "sigo acá" de cada dispositivo. Mientras alguien no tiene señal, sus fichajes quedan guardados en su teléfono y recién se ven acá cuando vuelve la conexión.
            </p>

            {alertas.length > 0 && (
                <div style={{ backgroundColor: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    {alertas.map((a, i) => (
                        <span key={i} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.85rem", color: "#92400E", fontWeight: 600 }}>
                            <AlertTriangle size={14} /> {a}
                        </span>
                    ))}
                </div>
            )}

            {lista.length === 0 && (
                <p style={{ color: c.textoSecundario, fontSize: "0.85rem" }}>No hay actividad reciente de ningún usuario.</p>
            )}
            {lista.length > 0 && (
                <>
                    <h3 data-testid="seccion-en-linea" style={{ fontSize: "0.95rem", color: "#047857", margin: "0 0 8px 0", display: "flex", alignItems: "center", gap: "6px" }}>
                        <Wifi size={16} /> En línea ({enLinea.length})
                    </h3>
                    <div data-testid="lista-en-linea" style={grilla}>
                        {enLinea.length === 0 && <p style={{ color: c.textoSecundario, fontSize: "0.85rem", margin: 0 }}>Nadie está en línea en este momento.</p>}
                        {enLinea.map((p) => tarjeta(p, true))}
                    </div>
                    <h3 data-testid="seccion-sin-conexion" style={{ fontSize: "0.95rem", color: "#B91C1C", margin: "20px 0 8px 0", display: "flex", alignItems: "center", gap: "6px" }}>
                        <WifiOff size={16} /> Sin conexión ({sinConexion.length})
                    </h3>
                    <div data-testid="lista-sin-conexion" style={grilla}>
                        {sinConexion.length === 0 && <p style={{ color: c.textoSecundario, fontSize: "0.85rem", margin: 0 }}>Nadie está sin conexión.</p>}
                        {sinConexion.map((p) => tarjeta(p, false))}
                    </div>
                </>
            )}
        </div>
    );
};

export default PanelPresenciaComponent;

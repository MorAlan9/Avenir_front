import React, { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Cartel fijo arriba del contenido mientras el dispositivo no tiene conexión.
 * Sin él, las listas que no pudieron cargar se ven vacías ("No hay ... todavía") y parece que se perdieron los datos.
 */
const AvisoSinConexion: React.FC = () => {
    const [enLinea, setEnLinea] = useState(navigator.onLine);

    useEffect(() => {
        const conectar = () => setEnLinea(true);
        const desconectar = () => setEnLinea(false);
        window.addEventListener("online", conectar);
        window.addEventListener("offline", desconectar);
        return () => {
            window.removeEventListener("online", conectar);
            window.removeEventListener("offline", desconectar);
        };
    }, []);

    if (enLinea) return null;

    return (
        <div
            role="alert"
            data-testid="aviso-sin-conexion"
            style={{ display: "flex", alignItems: "flex-start", gap: "10px", background: "#FEF2F2", border: "1px solid #FCA5A5", color: "#991B1B", borderRadius: "10px", padding: "12px 14px", marginBottom: "16px", fontSize: "0.88rem", lineHeight: 1.4 }}
        >
            <WifiOff size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
            <span>
                <strong>Sin conexión.</strong> Lo que ves puede estar incompleto o desactualizado (una lista vacía puede significar que no pudo cargar)
                y los cambios que guardes en esta pantalla no se van a enviar. Solo <strong>Ingreso y Egreso</strong> se guarda en tu dispositivo y se envía solo cuando vuelva la señal.
            </span>
        </div>
    );
};

export default AvisoSinConexion;

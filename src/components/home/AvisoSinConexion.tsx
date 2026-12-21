import React, { useEffect, useState } from "react";
import { WifiOff, CloudUpload } from "lucide-react";
import { EVENTO_GUARDADO_LOCAL } from "../../service/offline/adaptador";

/**
 * Cartel fijo arriba del contenido mientras el dispositivo no tiene conexión, y aviso breve cada vez que un cambio
 * queda guardado en el dispositivo. Sin el cartel, las listas que no pudieron cargar se verían vacías y parecería que se perdieron datos.
 */
const AvisoSinConexion: React.FC = () => {
    const [enLinea, setEnLinea] = useState(navigator.onLine);
    const [guardado, setGuardado] = useState<string | null>(null);

    useEffect(() => {
        const conectar = () => setEnLinea(true);
        const desconectar = () => setEnLinea(false);
        let t: ReturnType<typeof setTimeout> | undefined;
        const alGuardar = (e: Event) => {
            setGuardado(String((e as CustomEvent).detail?.etiqueta ?? "Cambio"));
            clearTimeout(t);
            t = setTimeout(() => setGuardado(null), 6000);
        };
        window.addEventListener("online", conectar);
        window.addEventListener("offline", desconectar);
        window.addEventListener(EVENTO_GUARDADO_LOCAL, alGuardar);
        return () => {
            window.removeEventListener("online", conectar);
            window.removeEventListener("offline", desconectar);
            window.removeEventListener(EVENTO_GUARDADO_LOCAL, alGuardar);
            clearTimeout(t);
        };
    }, []);

    return (
        <>
            {!enLinea && (
                <div role="alert" data-testid="aviso-sin-conexion" style={{ display: "flex", alignItems: "flex-start", gap: "10px", background: "#FEF2F2", border: "1px solid #FCA5A5", color: "#991B1B", borderRadius: "10px", padding: "12px 14px", marginBottom: "16px", fontSize: "0.88rem", lineHeight: 1.4 }}>
                    <WifiOff size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
                    <span>
                        <strong>Sin conexión.</strong> Podés seguir trabajando: lo que cargues o modifiques se guarda en este dispositivo y se envía solo cuando vuelva la señal.
                        Ojo: lo que ves es lo último que se descargó y puede estar desactualizado (una lista vacía puede significar que nunca se descargó).
                    </span>
                </div>
            )}
            {guardado && (
                <div role="status" data-testid="aviso-guardado-local" style={{ position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)", zIndex: 9999, display: "flex", alignItems: "center", gap: "8px", background: "#064E3B", color: "#fff", borderRadius: "999px", padding: "10px 18px", fontSize: "0.88rem", boxShadow: "0 8px 24px rgba(0,0,0,.3)" }}>
                    <CloudUpload size={16} /> {guardado}: guardado en este dispositivo, se enviará al volver la conexión.
                </div>
            )}
        </>
    );
};

export default AvisoSinConexion;

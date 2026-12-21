import React, { useState, useEffect } from "react";
import {
  Users,
  Key,
  Building2,
  Clock,
  ShieldAlert,
  Sun,
  Moon,
  LogOut,
  FlaskConical,
  User,
  Mail,
  ShieldCheck,
  FileCheck,
  ClipboardList,
  UserCheck,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Compass,
  Timer,
  Package,
  Fuel,
  FileText,
  Calendar,
  UserCircle2,
  Activity,
  ClipboardCheck,
  ListChecks,
  LifeBuoy,
  Radio,
  Sparkles,
  BarChart3,
  Camera,
  AlertTriangle,
  CalendarClock,
  GraduationCap,
  HardHat,
  Gauge,
  Siren
} from "lucide-react";
import api from "../../service/api";
import { calcularSesionActualizada } from "../../service/authHelper";
import { obtenerPendientes, limpiarSesionConservandoPendientes } from "../../service/offlineQueue";
import logoAvenir from "../../assets/avenir-logo.png";
import GestorUsuarios from "../gestorUsuarios/gestorUsuarios";
import GestorRoles from "../gestorRoles/gestorRoles";
import EmpresaComponent from "../empresa/EmpresaComponent";
import RegistroHorarioComponent from "../Horarios/RegistroHorariosComponents";
import RegistroAsistenciaComponent from "../Horarios/RegistroAsistenciaComponent";
import { AdminCatalogosPage } from "../AdminCatalogosPage";
import { GestionAtsComponent } from "../ats/GestionAtsComponent";
import { IperFormularioWizard } from "../IperFormularioWizard";
import GestorPermisosUsuarios from "../gestorUsuarios/GestorPermisosUsuarios";
import { MapaGeolocalizacion } from "../mapa/MapaGeolocalizacion";
import GestionInsumosComponent from "../insumos/GestionInsumosComponent";
import ViaticosComponent from "../insumos/ViaticosComponent";
import AsignacionTareasComponent from "../tareas/AsignacionTareasComponent";
import CentroAyudaComponent from "../ayuda/CentroAyudaComponent";
import BienvenidaModal from "../ayuda/BienvenidaModal";
import IngresoObligatorioGate from "./IngresoObligatorioGate";
import AyudaFlotante from "../ayuda/AyudaFlotante";
import ConectividadIndicador from "./ConectividadIndicador";
import AvisoSinConexion from "./AvisoSinConexion";
import LimiteDeErrores from "../common/LimiteDeErrores";
import { EVENTO_SINCRONIZADO } from "../../service/offline/sincronizador";
import InstalarAppBoton from "../pwa/InstalarAppBoton";
import PresenciaHeartbeat from "./PresenciaHeartbeat";
import PanelPresenciaComponent from "../presencia/PanelPresenciaComponent";
import { vistaAModulo } from "../ayuda/contenidoAyuda";
import GestionDocumentosComponent from "../documentos/GestionDocumentosComponent";
import HistorialIperComponent from "../iper/HistorialIperComponent";
import EstadisticasComponent from "../estadisticas/EstadisticasComponent";
import RelevamientosComponent from "../relevamientos/RelevamientosComponent";
import IncidentesComponent from "../incidentes/IncidentesComponent";
import VencimientosComponent from "../vencimientos/VencimientosComponent";
import CapacitacionesComponent from "../capacitaciones/CapacitacionesComponent";
import EppComponent from "../epp/EppComponent";
import MedicionesComponent from "../mediciones/MedicionesComponent";
import AuditoriasComponent from "../auditorias/AuditoriasComponent";
import EmergenciasComponent from "../emergencias/EmergenciasComponent";
import CronogramaComponent from "../cronograma/CronogramaComponent";
import MiPerfilComponent from "../estado/MiPerfilComponent";
import EstadoSistemaComponent from "../estado/EstadoSistemaComponent";
import "./home.css";

interface PermisoBD {
    idPermiso?: number;
    nombre: string;
}

interface RolBD {
    idTipoPersona: number;
    nombre: string;
    permisos?: PermisoBD[];
}

const TITULOS_VISTA: Record<string, string> = {
    usuarios: "Usuarios", roles: "Roles", empresas: "Empresas", horarios: "Horarios", asistencia: "Ingreso y egreso",
    iper: "Parámetros IPER", "iper-form": "Formulario IPER", "iper-historial": "Historial IPER", ats: "Análisis de trabajo seguro (ATS)",
    "permisos-usuario": "Permisos por empleado", mapa: "Mapa", insumos: "Insumos", viaticos: "Viáticos", tareas: "Asignación de tareas",
    documentos: "Documentos", cronograma: "Cronograma", "mi-perfil": "Mi perfil", "estado-sistema": "Estado del sistema",
    ayuda: "Centro de ayuda", presencia: "Usuarios conectados", estadisticas: "Estadísticas", relevamientos: "Relevamientos",
};

const Home: React.FC = () => {
    const [vistaActiva, setVistaActiva] = useState<"usuarios" | "roles" | "empresas" | "horarios" | "asistencia" | "iper" | "iper-form" | "iper-historial" | "ats" | "permisos-usuario" | "mapa" | "insumos" | "viaticos" | "tareas" | "documentos" | "cronograma" | "mi-perfil" | "estado-sistema" | "ayuda" | "presencia" | "estadisticas" | "relevamientos" | "incidentes" | "vencimientos" | "capacitaciones" | "epp" | "mediciones" | "auditorias" | "emergencias">("usuarios");
    // Cuando se envían los cambios hechos sin conexión, la pantalla abierta se recarga para mostrar los datos reales (salvo que la persona esté escribiendo).
    const [versionDatos, setVersionDatos] = useState(0);
    useEffect(() => {
        const alSincronizar = () => {
            const a = document.activeElement as HTMLElement | null;
            if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
            setVersionDatos((v) => v + 1);
        };
        window.addEventListener(EVENTO_SINCRONIZADO, alSincronizar);
        return () => window.removeEventListener(EVENTO_SINCRONIZADO, alSincronizar);
    }, []);
    const [rolesDisponibles, setRolesDisponibles] = useState<RolBD[]>([]);
    const [rolActivoTesting, setRolActivoTesting] = useState<string>("");

    const [esAdminReal, setEsAdminReal] = useState<boolean>(false);

    const [usuarioData, setUsuarioData] = useState({ nombre: "", apellido: "", email: "", rol: "" });
    const [horaActual, setHoraActual] = useState<string>("");
    const [horaInicioSesion, setHoraInicioSesion] = useState<string>("");

    const [puntoEnfocadoMapa, setPuntoEnfocadoMapa] = useState<{ lat: number; lng: number; titulo?: string; timestamp?: number } | null>(null);

    const [sidebarAbierta, setSidebarAbierta] = useState<boolean>(() => window.innerWidth > 768);
    const esMobileRef = React.useRef<boolean>(window.innerWidth <= 768);

    useEffect(() => {
        const alRedimensionar = () => {
            const esMobileAhora = window.innerWidth <= 768;
            if (esMobileAhora !== esMobileRef.current) {
                esMobileRef.current = esMobileAhora;
                setSidebarAbierta(!esMobileAhora);
            }
        };
        window.addEventListener("resize", alRedimensionar);
        return () => window.removeEventListener("resize", alRedimensionar);
    }, []);
    const [catAdministracion, setCatAdministracion] = useState<boolean>(true);
    const [catSeguridad, setCatSeguridad] = useState<boolean>(true);
    const [catCampo, setCatCampo] = useState<boolean>(true);
    const [catRecursos, setCatRecursos] = useState<boolean>(true);
    const [catDocumentacion, setCatDocumentacion] = useState<boolean>(true);

    const [darkMode, setDarkMode] = useState<boolean>(() => {
        return localStorage.getItem("theme") === "dark";
    });

    useEffect(() => {
        if (darkMode) {
            document.body.classList.add("dark-mode");
            localStorage.setItem("theme", "dark");
        } else {
            document.body.classList.remove("dark-mode");
            localStorage.setItem("theme", "light");
        }
    }, [darkMode]);

    // Al elegir una pantalla: en el celular se cierra el menú (antes quedaba tapando todo) y el foco pasa al contenido
    // (a quien navega con teclado o lector de pantalla se le anuncia la nueva pantalla y no tiene que volver a recorrer el menú).
    const primeraVista = React.useRef(true);
    useEffect(() => {
        if (primeraVista.current) { primeraVista.current = false; return; }
        if (window.innerWidth <= 768) setSidebarAbierta(false);
        document.getElementById("contenido-principal")?.focus({ preventScroll: true });
    }, [vistaActiva]);

    const toggleDarkMode = () => {
        setDarkMode((prev) => !prev);
    };

    const [mostrarBienvenida, setMostrarBienvenida] = useState(false);

    useEffect(() => {
        const email = localStorage.getItem("email");
        if (!email) return;
        const clave = `bienvenida_vista_${email}`;
        if (!localStorage.getItem(clave)) {
            setMostrarBienvenida(true);
            localStorage.setItem(clave, "true");
        }
    }, []);

    const cargarListaRoles = async () => {
        try {
            const res = await api.get("/roles");
            if (Array.isArray(res.data)) {
                setRolesDisponibles(res.data);
            }
        } catch (err) {
            console.error("Error al cargar roles para testing:", err);
        }
    };

    useEffect(() => {
        const actualizarHora = () => {
            const ahora = new Date();
            setHoraActual(ahora.toLocaleTimeString());
        };
        actualizarHora();
        const intervalId = setInterval(actualizarHora, 1000);

        let horaLogin = localStorage.getItem("horaInicioSesion");
        if (!horaLogin) {
            horaLogin = new Date().toLocaleTimeString();
            localStorage.setItem("horaInicioSesion", horaLogin);
        }
        setHoraInicioSesion(horaLogin);

        const email = localStorage.getItem("email") || "";
        const rolOriginal = (localStorage.getItem("rolOriginal") || "").toUpperCase();

        let rolSimuladoActual = "PENDIENTE";
        let nombre = "";
        let apellido = "";

        const usuarioStorage = localStorage.getItem("usuario");
        if (usuarioStorage) {
            try {
                const u = JSON.parse(usuarioStorage);
                rolSimuladoActual = u.rol ? String(u.rol).toUpperCase() : "PENDIENTE";
                nombre = u.nombre || "";
                apellido = u.apellido || "";
            } catch (e) {
                console.error("Error al parsear usuario:", e);
            }
        }

        setUsuarioData({ nombre, apellido, email, rol: rolSimuladoActual });
        setRolActivoTesting(rolSimuladoActual);

        if (rolOriginal === "ADMINISTRADOR" || rolSimuladoActual === "ADMINISTRADOR") {
            setEsAdminReal(true);
            if (!localStorage.getItem("rolOriginal")) {
                localStorage.setItem("rolOriginal", "ADMINISTRADOR");
            }
        }

        cargarListaRoles();

        const handleEventoRolesActualizados = () => {
            cargarListaRoles();
        };

        window.addEventListener("rolesActualizados", handleEventoRolesActualizados);

        // Los permisos se guardan al iniciar sesion: se vuelven a pedir al servidor para que tildar uno en Roles se note sin salir.
        const refrescarSesion = async () => {
            if (!localStorage.getItem("token")) return;
            try {
                const res = await api.get("/usuarios/yo");
                const guardada = JSON.parse(localStorage.getItem("usuario") || "{}");
                const nueva = calcularSesionActualizada(guardada, localStorage.getItem("rolOriginal") || "", res.data || {});
                if (nueva) {
                    localStorage.setItem("usuario", JSON.stringify(nueva));
                    localStorage.setItem("rolOriginal", String(nueva.rol));
                    window.location.reload();
                }
            } catch {
                // sin conexion o sesion vencida: se sigue con lo guardado
            }
        };
        refrescarSesion();
        window.addEventListener("focus", refrescarSesion);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener("rolesActualizados", handleEventoRolesActualizados);
            window.removeEventListener("focus", refrescarSesion);
        };
    }, []);

    const handleCambiarRolTesting = async (nombreNuevoRol: string) => {
        const usuarioStorage = localStorage.getItem("usuario");
        if (!usuarioStorage) return;

        try {
            const res = await api.get("/roles");
            const rolesFrescos: RolBD[] = Array.isArray(res.data) ? res.data : rolesDisponibles;

            const rolEncontrado = rolesFrescos.find(
                (r) => r.nombre.toUpperCase() === nombreNuevoRol.toUpperCase()
            );

            const usuarioObj = JSON.parse(usuarioStorage);

            let nuevosPermisos: string[] = [];
            if (rolEncontrado && Array.isArray(rolEncontrado.permisos)) {
                nuevosPermisos = rolEncontrado.permisos.map((p) => typeof p === 'string' ? p : p.nombre);
            }

            if (nombreNuevoRol.toUpperCase() === "ADMINISTRADOR") {
                nuevosPermisos = ["*"];
            }

            usuarioObj.rol = nombreNuevoRol.toUpperCase();
            usuarioObj.permisos = nuevosPermisos;

            localStorage.setItem("usuario", JSON.stringify(usuarioObj));
            setRolActivoTesting(nombreNuevoRol.toUpperCase());

            window.location.reload();
        } catch (err) {
            console.error("Error al cambiar rol para testing:", err);
            window.location.reload();
        }
    };

    const handleCerrarSesion = () => {
        const sinEnviar = obtenerPendientes().length;
        if (sinEnviar > 0 && !window.confirm(
            `Tenés ${sinEnviar} fichaje${sinEnviar > 1 ? "s" : ""} sin enviar guardado${sinEnviar > 1 ? "s" : ""} en este dispositivo.\n\n` +
            "Si salís ahora no se pierden: se envían solos la próxima vez que ingreses con tu usuario y haya conexión.\n\n¿Salir igual?"
        )) {
            return;
        }
        limpiarSesionConservandoPendientes();
        // replace: el panel no queda en el historial, así que "Atrás" no lo vuelve a mostrar.
        window.location.replace("/login");
    };

    // Si el navegador restaura el panel desde su memoria (botón Atrás) y ya no hay sesión, vuelve al login.
    useEffect(() => {
        const alMostrar = (e: PageTransitionEvent) => {
            if (e.persisted && !localStorage.getItem("token")) window.location.replace("/login");
        };
        window.addEventListener("pageshow", alMostrar);
        return () => window.removeEventListener("pageshow", alMostrar);
    }, []);

    const handleIrAlMapaConZoom = (punto: { lat: number; lng: number; titulo?: string }) => {
        setPuntoEnfocadoMapa({ ...punto, timestamp: Date.now() });
        setVistaActiva("mapa");
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh" }}>

            {}
            {sidebarAbierta && (
                <div
                    className="backdrop-sidebar-movil"
                    onClick={() => setSidebarAbierta(false)}
                />
            )}

            {}
            <aside
                aria-label="Menú de navegación"
                className={sidebarAbierta ? "sidebar-app sidebar-movil-abierta" : "sidebar-app"}
                style={{
                width: sidebarAbierta ? "260px" : "70px",
                minWidth: sidebarAbierta ? "260px" : "70px",
                flexShrink: 0,
                backgroundColor: darkMode ? "#0B132B" : "#064E3B",
                color: "#FFFFFF",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                display: "flex",
                flexDirection: "column",
                borderRight: darkMode ? "1px solid #1E293B" : "none",
                boxShadow: "4px 0 15px rgba(0,0,0,0.15)",
                zIndex: 1000,
                position: "sticky",
                top: 0,
                height: "100vh",
                overflowY: "auto"
            }}>
                {}
                <div style={{
                    padding: "16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: sidebarAbierta ? "space-between" : "center",
                    borderBottom: "1px solid rgba(255,255,255,0.1)"
                }}>
                    {sidebarAbierta && (
                        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "8px", padding: "4px 10px", display: "flex", alignItems: "center" }}>
                            <img src={logoAvenir} alt="Avenir" style={{ height: "30px" }} />
                        </div>
                    )}
                    <button
                        onClick={() => setSidebarAbierta(!sidebarAbierta)}
                        aria-label={sidebarAbierta ? "Cerrar el menú lateral" : "Abrir el menú lateral"}
                        aria-expanded={sidebarAbierta}
                        style={{ backgroundColor: "transparent", border: "none", color: "#FFF", cursor: "pointer", padding: "4px" }}
                        className="btn-interactive"
                    >
                        {sidebarAbierta ? <X size={20} /> : <Menu size={22} />}
                    </button>
                </div>

                {}
                <div style={{ flex: 1, padding: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>

                    {}
                    <div>
                        {sidebarAbierta ? (
                            <button
                                onClick={() => setCatAdministracion(!catAdministracion)}
                                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "transparent", border: "none", color: "#94A3B8", padding: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", textTransform: "uppercase" }}
                            >
                                <span>Administración</span>
                                {catAdministracion ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "10px 0" }} />}

                        {(catAdministracion || !sidebarAbierta) && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <button onClick={() => setVistaActiva("usuarios")} style={{ backgroundColor: vistaActiva === "usuarios" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Users size={18} /> {sidebarAbierta && "Usuarios"}</button>
                                <button onClick={() => setVistaActiva("permisos-usuario")} style={{ backgroundColor: vistaActiva === "permisos-usuario" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><UserCheck size={18} /> {sidebarAbierta && "Permisos Empleado"}</button>
                                <button onClick={() => setVistaActiva("roles")} style={{ backgroundColor: vistaActiva === "roles" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Key size={18} /> {sidebarAbierta && "Roles"}</button>
                                <button onClick={() => setVistaActiva("empresas")} style={{ backgroundColor: vistaActiva === "empresas" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Building2 size={18} /> {sidebarAbierta && "Empresas"}</button>
                                <button onClick={() => setVistaActiva("horarios")} style={{ backgroundColor: vistaActiva === "horarios" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Clock size={18} /> {sidebarAbierta && "Horarios"}</button>
                                <button onClick={() => setVistaActiva("asistencia")} style={{ backgroundColor: vistaActiva === "asistencia" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Timer size={18} /> {sidebarAbierta && "Ingreso y Egreso"}</button>
                                <button onClick={() => setVistaActiva("mi-perfil")} style={{ backgroundColor: vistaActiva === "mi-perfil" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><UserCircle2 size={18} /> {sidebarAbierta && "Mi Perfil"}</button>
                            </div>
                        )}
                    </div>

                    {}
                    <div style={{ marginTop: "10px" }}>
                        {sidebarAbierta ? (
                            <button
                                onClick={() => setCatRecursos(!catRecursos)}
                                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "transparent", border: "none", color: "#94A3B8", padding: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", textTransform: "uppercase" }}
                            >
                                <span>Recursos</span>
                                {catRecursos ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "10px 0" }} />}

                        {(catRecursos || !sidebarAbierta) && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <button onClick={() => setVistaActiva("insumos")} style={{ backgroundColor: vistaActiva === "insumos" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Package size={18} /> {sidebarAbierta && "Insumos"}</button>
                                <button onClick={() => setVistaActiva("viaticos")} style={{ backgroundColor: vistaActiva === "viaticos" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Fuel size={18} /> {sidebarAbierta && "Viáticos (Pago x KM)"}</button>
                                <button onClick={() => setVistaActiva("relevamientos")} style={{ backgroundColor: vistaActiva === "relevamientos" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Camera size={18} /> {sidebarAbierta && "Relevamientos"}</button>
                                <button onClick={() => setVistaActiva("incidentes")} style={{ backgroundColor: vistaActiva === "incidentes" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><AlertTriangle size={18} /> {sidebarAbierta && "Accidentes e incidentes"}</button>
                                <button onClick={() => setVistaActiva("vencimientos")} style={{ backgroundColor: vistaActiva === "vencimientos" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><CalendarClock size={18} /> {sidebarAbierta && "Vencimientos legales"}</button>
                                <button onClick={() => setVistaActiva("capacitaciones")} style={{ backgroundColor: vistaActiva === "capacitaciones" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><GraduationCap size={18} /> {sidebarAbierta && "Capacitaciones"}</button>
                                <button onClick={() => setVistaActiva("epp")} style={{ backgroundColor: vistaActiva === "epp" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><HardHat size={18} /> {sidebarAbierta && "Entrega de EPP"}</button>
                                <button onClick={() => setVistaActiva("mediciones")} style={{ backgroundColor: vistaActiva === "mediciones" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Gauge size={18} /> {sidebarAbierta && "Mediciones de higiene"}</button>
                                <button onClick={() => setVistaActiva("auditorias")} style={{ backgroundColor: vistaActiva === "auditorias" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><ClipboardCheck size={18} /> {sidebarAbierta && "Auditorías"}</button>
                                <button onClick={() => setVistaActiva("emergencias")} style={{ backgroundColor: vistaActiva === "emergencias" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Siren size={18} /> {sidebarAbierta && "Plan de emergencia"}</button>
                                <button onClick={() => setVistaActiva("estadisticas")} style={{ backgroundColor: vistaActiva === "estadisticas" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><BarChart3 size={18} /> {sidebarAbierta && "Estadísticas"}</button>
                                <button onClick={() => setVistaActiva("tareas")} style={{ backgroundColor: vistaActiva === "tareas" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><ListChecks size={18} /> {sidebarAbierta && "Asignación de Tareas"}</button>
                            </div>
                        )}
                    </div>

                    {}
                    <div style={{ marginTop: "10px" }}>
                        {sidebarAbierta ? (
                            <button
                                onClick={() => setCatDocumentacion(!catDocumentacion)}
                                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "transparent", border: "none", color: "#94A3B8", padding: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", textTransform: "uppercase" }}
                            >
                                <span>Documentación</span>
                                {catDocumentacion ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "10px 0" }} />}

                        {(catDocumentacion || !sidebarAbierta) && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <button onClick={() => setVistaActiva("documentos")} style={{ backgroundColor: vistaActiva === "documentos" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><FileText size={18} /> {sidebarAbierta && "Documentos"}</button>
                                <button onClick={() => setVistaActiva("cronograma")} style={{ backgroundColor: vistaActiva === "cronograma" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Calendar size={18} /> {sidebarAbierta && "Cronograma"}</button>
                            </div>
                        )}
                    </div>

                    {}
                    <div style={{ marginTop: "10px" }}>
                        {sidebarAbierta ? (
                            <button
                                onClick={() => setCatSeguridad(!catSeguridad)}
                                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "transparent", border: "none", color: "#94A3B8", padding: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", textTransform: "uppercase" }}
                            >
                                <span>Seguridad e Higiene</span>
                                {catSeguridad ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "10px 0" }} />}

                        {(catSeguridad || !sidebarAbierta) && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <button onClick={() => setVistaActiva("iper")} style={{ backgroundColor: vistaActiva === "iper" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><ShieldAlert size={18} className="icon-pulse" /> {sidebarAbierta && "Parámetros IPER"}</button>
                                <button onClick={() => setVistaActiva("iper-form")} style={{ backgroundColor: vistaActiva === "iper-form" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><ClipboardList size={18} /> {sidebarAbierta && "Formulario IPER"}</button>
                                <button onClick={() => setVistaActiva("iper-historial")} style={{ backgroundColor: vistaActiva === "iper-historial" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><ClipboardCheck size={18} /> {sidebarAbierta && "Historial IPER"}</button>
                                <button onClick={() => setVistaActiva("ats")} style={{ backgroundColor: vistaActiva === "ats" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><FileCheck size={18} /> {sidebarAbierta && "ATS Campo"}</button>
                            </div>
                        )}
                    </div>

                    {}
                    <div style={{ marginTop: "10px" }}>
                        {sidebarAbierta ? (
                            <button
                                onClick={() => setCatCampo(!catCampo)}
                                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "transparent", border: "none", color: "#94A3B8", padding: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer", textTransform: "uppercase" }}
                            >
                                <span>Monitoreo Campo</span>
                                {catCampo ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.1)", margin: "10px 0" }} />}

                        {(catCampo || !sidebarAbierta) && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                <button onClick={() => { setPuntoEnfocadoMapa(null); setVistaActiva("mapa"); }} style={{ backgroundColor: vistaActiva === "mapa" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Compass size={18} /> {sidebarAbierta && "Mapa 2D"}</button>
                                <button onClick={() => setVistaActiva("estado-sistema")} style={{ backgroundColor: vistaActiva === "estado-sistema" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Activity size={18} /> {sidebarAbierta && "Estado del Sistema"}</button>
                                <button onClick={() => setVistaActiva("presencia")} style={{ backgroundColor: vistaActiva === "presencia" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><Radio size={18} /> {sidebarAbierta && "Usuarios Conectados"}</button>
                                <button onClick={() => setVistaActiva("ayuda")} style={{ backgroundColor: vistaActiva === "ayuda" ? "#059669" : "transparent", color: "#FFFFFF", border: "none", padding: "8px 10px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left" }} className="btn-interactive"><LifeBuoy size={18} /> {sidebarAbierta && "Centro de Ayuda"}</button>
                            </div>
                        )}
                    </div>
                </div>

                {}
                <div style={{ padding: "12px", borderTop: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <button type="button" className="theme-toggle-btn btn-interactive" onClick={() => setMostrarBienvenida(true)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", fontSize: "0.8rem", width: "100%", justifyContent: sidebarAbierta ? "flex-start" : "center" }}>
                        <Sparkles size={16} />
                        {sidebarAbierta && "¿Cómo funciona?"}
                    </button>

                    <button type="button" className="theme-toggle-btn btn-interactive" onClick={toggleDarkMode} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", fontSize: "0.8rem", width: "100%", justifyContent: sidebarAbierta ? "flex-start" : "center" }}>
                        {darkMode ? <Moon size={16} /> : <Sun size={16} />}
                        {sidebarAbierta && (darkMode ? "Oscuro" : "Claro")}
                    </button>

                    <button
                        onClick={handleCerrarSesion}
                        className="btn-interactive"
                        style={{
                            backgroundColor: "#DC2626",
                            color: "#FFFFFF",
                            border: "none",
                            padding: "8px",
                            borderRadius: "5px",
                            cursor: "pointer",
                            fontWeight: "bold",
                            fontSize: "0.8rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            width: "100%",
                            justifyContent: sidebarAbierta ? "flex-start" : "center"
                        }}
                    >
                        <LogOut size={16} /> {sidebarAbierta && "Salir"}
                    </button>
                </div>
            </aside>

            {}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>

                {}
                <nav aria-label="Información de la sesión" style={{
                    backgroundColor: darkMode ? "#0B132B" : "#064E3B",
                    borderBottom: darkMode ? "1px solid #10B981" : "none",
                    padding: "12px 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    boxShadow: darkMode ? "0 0 15px rgba(16,185,129,0.2)" : "0 4px 6px rgba(0,0,0,0.1)",
                    flexWrap: "wrap",
                    gap: "12px",
                    transition: "all 0.3s ease"
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
                        <button
                            onClick={() => setSidebarAbierta(true)}
                            aria-label="Abrir el menú lateral"
                            className="btn-menu-movil"
                            style={{ backgroundColor: "transparent", border: "none", color: "#FFF", cursor: "pointer", padding: "4px" }}
                        >
                            <Menu size={22} />
                        </button>
                        <h2 style={{
                            color: darkMode ? "#38BDF8" : "#FFFFFF",
                            margin: 0,
                            fontSize: "1.25rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}>
                            <ShieldCheck size={24} color={darkMode ? "#38BDF8" : "#34D399"} />
                            Panel de Control
                        </h2>

                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                            backgroundColor: darkMode ? "#111827" : "#042F2E",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            border: darkMode ? "1px solid #38BDF8" : "1px solid #14B8A6"
                        }}>
                            <div style={{ display: "flex", flexWrap: "wrap", rowGap: "2px", gap: "8px", alignItems: "center", fontSize: "0.8rem", maxWidth: "min(70vw, 480px)" }}>
                                <span style={{ color: darkMode ? "#38BDF8" : "#A7F3D0", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                                    <User size={13} /> {usuarioData.nombre} {usuarioData.apellido}
                                </span>
                                <span style={{ color: "#6EE7B7" }} className="header-separador">|</span>
                                <span style={{ color: darkMode ? "#E2E8F0" : "#A7F3D0", display: "flex", alignItems: "center", gap: "4px", wordBreak: "break-all" }}>
                                    <Mail size={13} /> {usuarioData.email}
                                </span>
                                <span style={{ color: "#6EE7B7" }} className="header-separador">|</span>
                                <span style={{ color: "#FDE047", fontWeight: "bold" }}>Rol: {usuarioData.rol}</span>
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", fontSize: "0.75rem", color: "#E2E8F0" }}>
                                <span>Ingreso: <strong>{horaInicioSesion}</strong></span>
                                <span>Actual: <strong>{horaActual}</strong></span>
                            </div>
                        </div>

                        <ConectividadIndicador />
                        <InstalarAppBoton darkMode={darkMode} />

                        {esAdminReal && (
                            <div className="simulador-card" style={{
                                backgroundColor: darkMode ? "#1F2937" : "#065F46",
                                padding: "4px 10px",
                                borderRadius: "6px",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                flexWrap: "wrap",
                                minWidth: 0,
                                maxWidth: "100%",
                                border: darkMode ? "1px solid #10B981" : "1px dashed #34D399"
                            }}>
                                <span style={{ color: darkMode ? "#10B981" : "#99F6E4", fontSize: "0.75rem", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                                    <FlaskConical size={13} /> Simular Rol:
                                </span>
                                <select
                                    value={rolActivoTesting}
                                    onChange={(e) => handleCambiarRolTesting(e.target.value)}
                                    style={{
                                        backgroundColor: darkMode ? "#111827" : "#047857",
                                        color: "#FFFFFF",
                                        border: "1px solid #10B981",
                                        padding: "3px 6px",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        fontWeight: "bold",
                                        fontSize: "0.75rem",
                                        outline: "none",
                                        maxWidth: "min(220px, 60vw)"
                                    }}
                                >
                                    <option value="ADMINISTRADOR">ADMINISTRADOR (Todo Habilitado)</option>
                                    {rolesDisponibles
                                        .filter((r) => r.nombre.toUpperCase() !== "ADMINISTRADOR")
                                        .map((r) => (
                                            <option key={r.idTipoPersona} value={r.nombre.toUpperCase()}>
                                                {r.nombre.toUpperCase()}
                                            </option>
                                        ))}
                                </select>
                            </div>
                        )}
                    </div>
                </nav>

                {}
                <main id="contenido-principal" tabIndex={-1} aria-label="Contenido principal" style={{ padding: "20px", paddingBottom: "110px", flex: 1, minWidth: 0 }}>
                    <AvisoSinConexion />
                    {/* Encabezado principal para lectores de pantalla: anuncia la pantalla al cambiar de módulo */}
                    <h1 className="av-sr-only" aria-live="polite">{TITULOS_VISTA[vistaActiva] ?? "Avenir"}</h1>
                    <LimiteDeErrores reiniciarCon={`${vistaActiva}-${versionDatos}`}>
                    <div key={versionDatos} className={vistaActiva === "mapa" ? "av-pagina av-pagina-ancha" : "av-pagina"}>
                    {vistaActiva === "usuarios" && <GestorUsuarios onIrAlMapa={handleIrAlMapaConZoom} />}
                    {vistaActiva === "permisos-usuario" && <GestorPermisosUsuarios darkMode={darkMode} />}
                    {vistaActiva === "roles" && <GestorRoles />}
                    {vistaActiva === "empresas" && <EmpresaComponent onIrAlMapa={handleIrAlMapaConZoom} />}
                    {vistaActiva === "horarios" && <RegistroHorarioComponent />}
                    {vistaActiva === "asistencia" && <RegistroAsistenciaComponent />}
                    {vistaActiva === "insumos" && <GestionInsumosComponent />}
                    {vistaActiva === "viaticos" && <ViaticosComponent />}
                    {vistaActiva === "relevamientos" && <RelevamientosComponent />}
                    {vistaActiva === "incidentes" && <IncidentesComponent />}
                    {vistaActiva === "vencimientos" && <VencimientosComponent />}
                    {vistaActiva === "capacitaciones" && <CapacitacionesComponent />}
                    {vistaActiva === "epp" && <EppComponent />}
                    {vistaActiva === "mediciones" && <MedicionesComponent />}
                    {vistaActiva === "auditorias" && <AuditoriasComponent />}
                    {vistaActiva === "emergencias" && <EmergenciasComponent />}
                    {vistaActiva === "estadisticas" && <EstadisticasComponent />}
                    {vistaActiva === "tareas" && <AsignacionTareasComponent darkMode={darkMode} />}
                    {vistaActiva === "ayuda" && <CentroAyudaComponent darkMode={darkMode} />}
                    {vistaActiva === "iper" && <AdminCatalogosPage darkMode={darkMode} />}
                    {vistaActiva === "iper-form" && <IperFormularioWizard alEnviar={() => setVistaActiva("iper-historial")} />}
                    {vistaActiva === "iper-historial" && <HistorialIperComponent />}
                    {vistaActiva === "ats" && <GestionAtsComponent />}
                    {vistaActiva === "mapa" && <MapaGeolocalizacion darkMode={darkMode} puntoEnfocado={puntoEnfocadoMapa} />}
                    {vistaActiva === "documentos" && <GestionDocumentosComponent />}
                    {vistaActiva === "cronograma" && <CronogramaComponent />}
                    {vistaActiva === "mi-perfil" && <MiPerfilComponent />}
                    {vistaActiva === "estado-sistema" && <EstadoSistemaComponent />}
                    {vistaActiva === "presencia" && <PanelPresenciaComponent darkMode={darkMode} />}
                    </div>
                    </LimiteDeErrores>
                </main>
            </div>

            <PresenciaHeartbeat />

            <BienvenidaModal
                abierto={mostrarBienvenida}
                onCerrar={() => setMostrarBienvenida(false)}
                darkMode={darkMode}
            />

            <IngresoObligatorioGate darkMode={darkMode} />

            <AyudaFlotante
                moduloActual={vistaActiva !== "ayuda" ? (vistaAModulo[vistaActiva] || null) : null}
                darkMode={darkMode}
                onVerTodos={() => setVistaActiva("ayuda")}
            />
        </div>
    );
};

export default Home;

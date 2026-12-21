import React, { useState, useEffect } from "react";
import { ShieldAlert, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import api from "../service/api";
import {
  getTiposRiesgoActivos,
  getCategoriasRiesgoActivas,
  getCausasRiesgoActivas,
  getProbabilidadesActivas,
} from "../service/IperService";
import type { TipoRiesgo, CategoriaRiesgo, CausaRiesgo, ProbabilidadPrioridad } from "../types/iper";

interface Props {
  darkMode?: boolean;
  /** Se llama al terminar el envío (o el guardado en el dispositivo si no hay conexión): la pantalla vuelve al inicio sin recargar la web. */
  alEnviar?: () => void;
}

interface EmpresaOpcion {
  idEmpresa: number;
  nombre: string;
}

export const IperFormularioWizard: React.FC<Props> = ({ darkMode, alEnviar }) => {
  const [paso, setPaso] = useState(1);

  const isDark = darkMode ?? (
    document.documentElement.classList.contains("dark") ||
    document.body.classList.contains("dark") ||
    localStorage.getItem("theme") === "dark"
  );

  const [empresas, setEmpresas] = useState<EmpresaOpcion[]>([]);
  const [tiposRiesgo, setTiposRiesgo] = useState<TipoRiesgo[]>([]);
  const [categoriasRiesgo, setCategoriasRiesgo] = useState<CategoriaRiesgo[]>([]);
  const [causasRiesgo, setCausasRiesgo] = useState<CausaRiesgo[]>([]);
  const [nivelesCriticidad, setNivelesCriticidad] = useState<ProbabilidadPrioridad[]>([]);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [emp, tipos, categorias, causas, niveles] = await Promise.all([
          api.get("/empresas"),
          getTiposRiesgoActivos(),
          getCategoriasRiesgoActivas(),
          getCausasRiesgoActivas(),
          getProbabilidadesActivas(),
        ]);
        setEmpresas(Array.isArray(emp.data) ? emp.data.filter((e: any) => e.activo) : []);
        setTiposRiesgo(tipos);
        setCategoriasRiesgo(categorias);
        setCausasRiesgo(causas);
        setNivelesCriticidad(niveles);
      } catch (err) {
        console.error("Error al cargar catálogos IPER:", err);
      }
    };
    cargarCatalogos();
  }, []);

  const [formData, setFormData] = useState({
    idResponsable: "",
    fechaReporte: "",
    turno: "MAÑANA",
    empresa: "",
    sectorUbicacion: "",
    tipoRiesgo: "",
    descripcionRiesgo: "",
    causaRiesgo: "",
    categoriaRiesgo: "",
    probabilidadOcurrencia: "",
    prioridadRiesgo: "",
    nivelRiesgo: "",
    existenMedidas: "SI",
    descripcionMedidas: "",
    impactoPotencial: "",
    accionesSugeridas: "",
    responsableAcciones: "",
    fechaAlternativa: "",
    riesgoEliminado: "NO",
    impactoResidual: "",
    comentarios: "",
    fechaCierre: "",
    archivo: null as File | null
  });

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Avisa lo que falta antes de pasar al paso siguiente (el servidor también lo exige).
  const faltanteDelPaso = (): string | null => {
    if (paso === 1) {
      if (!formData.idResponsable.trim()) return "Indicá el responsable.";
      if (!formData.fechaReporte) return "Indicá la fecha de reporte.";
      if (formData.fechaReporte > new Date(Date.now() + 86400000).toISOString().slice(0, 10)) return "La fecha de reporte no puede ser futura.";
      if (!formData.empresa) return "Elegí la empresa auditada.";
    }
    if (paso === 2) {
      if (!formData.descripcionRiesgo.trim()) return "Describí el riesgo.";
      if (!formData.tipoRiesgo) return "Elegí el tipo de riesgo.";
    }
    if (paso === 6 && formData.fechaCierre && formData.fechaReporte && formData.fechaCierre < formData.fechaReporte) {
      return "La fecha de cierre no puede ser anterior a la fecha de reporte.";
    }
    return null;
  };
  const handleNext = () => {
    const falta = faltanteDelPaso();
    if (falta) { alert(falta); return; }
    setPaso(p => Math.min(p + 1, 6));
  };
  const handlePrev = () => setPaso(p => Math.max(p - 1, 1));

  const handleSubmitFinal = async () => {
    if (enviando) return;
    const falta = faltanteDelPaso();
    if (falta) { alert(falta); return; }
    setEnviando(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (key === "archivo" && val) {
          data.append("archivo", val);
        } else if (key !== "archivo") {
          data.append(key, String(val));
        }
      });

      const resp = await api.post("/iper/formularios", data, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      alert(resp.headers?.["x-pendiente"] === "1"
        ? "Sin conexión: el formulario IPER quedó guardado en este dispositivo y se enviará solo cuando vuelva la señal."
        : "¡Formulario IPER enviado con éxito!");
      if (alEnviar) alEnviar(); else window.location.href = "/home";
    } catch (err) {
      console.error("Error enviando IPER:", err);
      alert("Error al enviar el reporte IPER.");
    } finally {
      setEnviando(false);
    }
  };

  const theme = {
    cardBg: isDark ? "#0b132b" : "#FFFFFF",
    cardText: isDark ? "#F8FAFC" : "#0F172A",
    border: isDark ? "1px solid #1e293b" : "1px solid #E2E8F0",
    headerColor: isDark ? "#38BDF8" : "#064E3B",
    labelColor: isDark ? "#94A3B8" : "#475569",
    inputBg: isDark ? "#0f172a" : "#FFFFFF",
    inputBorder: isDark ? "1px solid #1e293b" : "1px solid #CBD5E1",
    inputText: isDark ? "#F8FAFC" : "#0F172A",
    btnPrevBg: isDark ? "#334155" : "#64748B",
  };

  const inputStyle: React.CSSProperties = {
    padding: "10px",
    borderRadius: "6px",
    backgroundColor: theme.inputBg,
    color: theme.inputText,
    border: theme.inputBorder,
    width: "100%",
    fontSize: "0.9rem",
    outline: "none"
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.85rem",
    color: theme.labelColor,
    fontWeight: "bold",
    marginBottom: "4px"
  };

  return (
    <div style={{ maxWidth: "850px", margin: "20px auto", padding: "0 15px" }}>
      <style>{`
        @media (max-width: 480px) {
          .iper-wizard-2col {
            grid-template-columns: 1fr !important;
          }
          .iper-wizard-card {
            padding: 16px !important;
          }
        }
      `}</style>
      <div className="iper-wizard-card" style={{
        backgroundColor: theme.cardBg,
        borderRadius: "12px",
        padding: "28px",
        border: theme.border,
        color: theme.cardText,
        boxShadow: isDark ? "0 10px 25px -5px rgba(0, 0, 0, 0.5)" : "0 2px 10px rgba(0, 0, 0, 0.05)"
      }}>
        <div style={{ textAlign: "center", marginBottom: "20px" }}>
          <h2 style={{ color: theme.headerColor, display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", margin: 0, fontSize: "1.4rem" }}>
            <ShieldAlert size={28} color="#10B981" /> Formulario IPER - Paso {paso} de 6
          </h2>
        </div>

        {}
        {paso === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={labelStyle}>Responsable</label>
              <input type="text" value={formData.idResponsable} onChange={e => handleChange("idResponsable", e.target.value)} required style={inputStyle} placeholder="Nombre del responsable..." />
            </div>

            <div className="iper-wizard-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <label style={labelStyle}>Fecha de Reporte</label>
                <input type="date" value={formData.fechaReporte} onChange={e => handleChange("fechaReporte", e.target.value)} required style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Turno</label>
                <select value={formData.turno} onChange={e => handleChange("turno", e.target.value)} style={inputStyle}>
                  <option value="MAÑANA">MAÑANA</option>
                  <option value="TARDE">TARDE</option>
                  <option value="NOCHE">NOCHE</option>
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Empresa Auditada</label>
              <select value={formData.empresa} onChange={e => handleChange("empresa", e.target.value)} style={inputStyle}>
                <option value="" disabled>Seleccione una empresa</option>
                {empresas.map(e => (
                  <option key={e.idEmpresa} value={e.nombre}>{e.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Sector de Ubicación</label>
              <input type="text" value={formData.sectorUbicacion} onChange={e => handleChange("sectorUbicacion", e.target.value)} style={inputStyle} placeholder="Ej. Depósito Central" />
            </div>
          </div>
        )}

        {}
        {paso === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={labelStyle}>Descripción del Riesgo</label>
              <textarea value={formData.descripcionRiesgo} onChange={e => handleChange("descripcionRiesgo", e.target.value)} style={{ ...inputStyle, minHeight: "80px" }} placeholder="Describa el riesgo detectado..." />
            </div>

            <div className="iper-wizard-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <label style={labelStyle}>Tipo de Riesgo</label>
                <select value={formData.tipoRiesgo} onChange={e => handleChange("tipoRiesgo", e.target.value)} style={inputStyle}>
                  <option value="" disabled>Seleccione un tipo</option>
                  {tiposRiesgo.map(t => <option key={t.id} value={t.nombre}>{t.nombre}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Categoría de Riesgo</label>
                <select value={formData.categoriaRiesgo} onChange={e => handleChange("categoriaRiesgo", e.target.value)} style={inputStyle}>
                  <option value="" disabled>Seleccione una categoría</option>
                  {categoriasRiesgo.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Causa de Riesgo</label>
              <select value={formData.causaRiesgo} onChange={e => handleChange("causaRiesgo", e.target.value)} style={inputStyle}>
                <option value="" disabled>Seleccione una causa</option>
                {causasRiesgo.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
              </select>
            </div>
          </div>
        )}

        {}
        {paso === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div className="iper-wizard-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <label style={labelStyle}>Probabilidad de Ocurrencia</label>
                <select value={formData.probabilidadOcurrencia} onChange={e => handleChange("probabilidadOcurrencia", e.target.value)} style={inputStyle}>
                  <option value="" disabled>Seleccione</option>
                  {nivelesCriticidad.map(n => <option key={n.id} value={n.nombre}>{n.nombre}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Prioridad del Riesgo</label>
                <select value={formData.prioridadRiesgo} onChange={e => handleChange("prioridadRiesgo", e.target.value)} style={inputStyle}>
                  <option value="" disabled>Seleccione</option>
                  {nivelesCriticidad.map(n => <option key={n.id} value={n.nombre}>{n.nombre}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Nivel de Riesgo General</label>
              <select value={formData.nivelRiesgo} onChange={e => handleChange("nivelRiesgo", e.target.value)} style={inputStyle}>
                <option value="" disabled>Seleccione</option>
                {nivelesCriticidad.map(n => <option key={n.id} value={n.nombre}>{n.nombre}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>¿Existen medidas de control actuales?</label>
              <select value={formData.existenMedidas} onChange={e => handleChange("existenMedidas", e.target.value)} style={inputStyle}>
                <option value="SI">SI</option>
                <option value="NO">NO</option>
              </select>
            </div>

            {formData.existenMedidas === "SI" && (
              <div>
                <label style={labelStyle}>Descripción de Medidas</label>
                <textarea value={formData.descripcionMedidas} onChange={e => handleChange("descripcionMedidas", e.target.value)} style={{ ...inputStyle, minHeight: "80px" }} placeholder="Detalle las medidas vigentes..." />
              </div>
            )}

            <div>
              <label style={labelStyle}>Impacto Potencial</label>
              <textarea value={formData.impactoPotencial} onChange={e => handleChange("impactoPotencial", e.target.value)} style={{ ...inputStyle, minHeight: "60px" }} placeholder="Ej. Lesión grave, daño material..." />
            </div>
          </div>
        )}

        {}
        {paso === 4 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={labelStyle}>Acciones Sugeridas</label>
              <textarea value={formData.accionesSugeridas} onChange={e => handleChange("accionesSugeridas", e.target.value)} style={{ ...inputStyle, minHeight: "80px" }} placeholder="Sugerencias de acción..." />
            </div>

            <div className="iper-wizard-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div>
                <label style={labelStyle}>Responsable de Implementación</label>
                <input type="text" value={formData.responsableAcciones} onChange={e => handleChange("responsableAcciones", e.target.value)} style={inputStyle} placeholder="Nombre del encargado..." />
              </div>
              <div>
                <label style={labelStyle}>Fecha Alternativa de Implementación</label>
                <input type="date" value={formData.fechaAlternativa} onChange={e => handleChange("fechaAlternativa", e.target.value)} style={inputStyle} />
              </div>
            </div>
          </div>
        )}

        {}
        {paso === 5 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={labelStyle}>¿El riesgo fue eliminado?</label>
              <select value={formData.riesgoEliminado} onChange={e => handleChange("riesgoEliminado", e.target.value)} style={inputStyle}>
                <option value="SI">SI</option>
                <option value="NO">NO</option>
                <option value="PARCIALMENTE">PARCIALMENTE</option>
                <option value="EN SEGUIMIENTO">EN SEGUIMIENTO</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Impacto Residual</label>
              <textarea value={formData.impactoResidual} onChange={e => handleChange("impactoResidual", e.target.value)} style={{ ...inputStyle, minHeight: "60px" }} placeholder="Riesgo remanente luego de aplicar medidas..." />
            </div>

            <div>
              <label style={labelStyle}>Comentario</label>
              <textarea value={formData.comentarios} onChange={e => handleChange("comentarios", e.target.value)} style={{ ...inputStyle, minHeight: "60px" }} placeholder="Observaciones finales..." />
            </div>
          </div>
        )}

        {}
        {paso === 6 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={labelStyle}>Fecha de Cierre</label>
              <input type="date" value={formData.fechaCierre} onChange={e => handleChange("fechaCierre", e.target.value)} style={inputStyle} />
            </div>

            <div>
              <label style={labelStyle}>Subir Archivo de Respaldos (Fotos / Documentos)</label>
              <input type="file" onChange={e => e.target.files && handleChange("archivo", e.target.files[0])} style={{ color: theme.inputText, fontSize: "0.85rem" }} />
            </div>
          </div>
        )}

        {}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "25px" }}>
          {paso > 1 && (
            <button onClick={handlePrev} className="btn-interactive" style={{ padding: "10px 18px", backgroundColor: theme.btnPrevBg, color: "#FFF", border: "none", borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontWeight: "bold" }}>
              <ArrowLeft size={16} /> Anterior
            </button>
          )}

          {paso < 6 ? (
            <button onClick={handleNext} className="btn-interactive" style={{ padding: "10px 18px", backgroundColor: "#10B981", color: "#FFF", border: "none", borderRadius: "6px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", fontWeight: "bold" }}>
              Siguiente <ArrowRight size={16} />
            </button>
          ) : (
            <button onClick={handleSubmitFinal} disabled={enviando} className="btn-interactive" style={{ padding: "10px 18px", backgroundColor: "#059669", color: "#FFF", border: "none", borderRadius: "6px", cursor: enviando ? "default" : "pointer", opacity: enviando ? 0.7 : 1, display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", fontWeight: "bold" }}>
              <CheckCircle2 size={16} /> {enviando ? "Enviando..." : "Enviar Formulario"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

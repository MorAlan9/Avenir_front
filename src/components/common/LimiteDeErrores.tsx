import React from "react";

interface Props { children: React.ReactNode; /** Cuando cambia (por ejemplo al ir a otro módulo) se vuelve a intentar mostrar la pantalla. */ reiniciarCon?: unknown }
interface Estado { fallo: boolean }

/**
 * Si una pantalla falla al dibujarse (por un dato inesperado), muestra un aviso con salida en vez de dejar toda la web en blanco.
 */
export default class LimiteDeErrores extends React.Component<Props, Estado> {
    state: Estado = { fallo: false };

    static getDerivedStateFromError(): Estado { return { fallo: true }; }

    componentDidCatch(error: unknown) { console.error("La pantalla falló al dibujarse", error); }

    componentDidUpdate(previas: Props) {
        if (this.state.fallo && previas.reiniciarCon !== this.props.reiniciarCon) this.setState({ fallo: false });
    }

    render() {
        if (!this.state.fallo) return this.props.children;
        return (
            <div role="alert" data-testid="pantalla-con-error" style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", color: "#991B1B", borderRadius: "12px", padding: "20px", margin: "20px 0" }}>
                <strong>Esta pantalla no pudo mostrarse.</strong>
                <p style={{ margin: "8px 0 12px" }}>Tus datos no se perdieron. Probá volver a intentar o elegí otra opción del menú.</p>
                <button type="button" onClick={() => this.setState({ fallo: false })}>Reintentar</button>
            </div>
        );
    }
}

import React, { useEffect, useRef } from "react";
import Globe from "globe.gl";
import "./Fondo3D.css";

const Fondo3D: React.FC = () => {
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const contenedor = containerRef.current;
        if (!contenedor) return;

        // El globo es solo decorativo: si el equipo no tiene aceleración 3D (WebGL) el fondo queda plano
        // y el formulario se ve igual. Antes la excepción dejaba toda la pantalla en blanco.
        let world: any;
        try {
            world = (Globe as any)()(contenedor)
                .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
                .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
                .backgroundColor("rgba(0,0,0,0)")
                .width(contenedor.clientWidth)
                .height(contenedor.clientHeight);

            world.controls().autoRotate = true;
            world.controls().autoRotateSpeed = 0.5;
            world.controls().enableZoom = false;
            world.pointOfView({ lat: -31.4167, lng: -64.1833, altitude: 2.1 });
        } catch (err) {
            console.warn("Fondo 3D no disponible (sin WebGL); se usa el fondo plano.", err);
            contenedor.innerHTML = "";
            return;
        }

        const manejarResize = () => {
            if (!contenedor) return;
            world.width(contenedor.clientWidth);
            world.height(contenedor.clientHeight);
        };
        window.addEventListener("resize", manejarResize);

        return () => {
            window.removeEventListener("resize", manejarResize);
            if (contenedor) contenedor.innerHTML = "";
        };
    }, []);

    return (
        <div className="fondo3d-wrapper">
            <div ref={containerRef} className="fondo3d-canvas" />
            <div className="fondo3d-overlay" />
        </div>
    );
};

export default Fondo3D;

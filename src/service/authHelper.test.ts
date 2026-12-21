import { describe, expect, it } from "vitest";
import { calcularSesionActualizada } from "./authHelper";

describe("calcularSesionActualizada", () => {
    const guardada = { rol: "SUPERVISOR", permisos: ["VER_EMPRESAS"], nombre: "Ana" };

    it("no hace nada si rol y permisos no cambiaron (aunque cambie el orden)", () => {
        expect(calcularSesionActualizada({ ...guardada, permisos: ["B", "A"] }, "SUPERVISOR", { rol: "supervisor", permisos: ["A", "B"] })).toBeNull();
    });
    it("toma los permisos nuevos que tildaron en Roles", () => {
        const r = calcularSesionActualizada(guardada, "SUPERVISOR", { rol: "SUPERVISOR", permisos: ["VER_EMPRESAS", "VER_INCIDENTES"] });
        expect(r?.permisos).toContain("VER_INCIDENTES");
        expect(r?.nombre).toBe("Ana");
    });
    it("toma un cambio de rol", () => {
        expect(calcularSesionActualizada(guardada, "SUPERVISOR", { rol: "ADMINISTRADOR", permisos: [] })?.rol).toBe("ADMINISTRADOR");
    });
    it("no pisa un rol simulado por un administrador", () => {
        expect(calcularSesionActualizada({ rol: "TECNICO", permisos: ["VER_X"] }, "ADMINISTRADOR", { rol: "ADMINISTRADOR", permisos: [] })).toBeNull();
    });
    it("ignora una respuesta sin rol", () => {
        expect(calcularSesionActualizada(guardada, "SUPERVISOR", {})).toBeNull();
    });
});

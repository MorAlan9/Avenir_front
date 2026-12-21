import { describe, expect, it } from "vitest";
import { aplicarCambioALectura, campoIdProbable, describir, esCacheable, esEncolable, esIdTemporal, extraerIdReal, idTemporalPendiente, nuevoIdTemporal, reemplazarId, rutaDe, separarId } from "./reglas";

describe("rutas y qué se guarda para después", () => {
    it("normaliza la ruta quitando dominio, /api y query", () => {
        expect(rutaDe("https://x.onrender.com/api/empresas/5?a=1")).toBe("/empresas/5");
        expect(rutaDe("empresas")).toBe("/empresas");
    });
    it("encola escrituras comunes pero no login, presencia ni fichajes (tienen su propio camino)", () => {
        expect(esEncolable("post", "/empresas")).toBe(true);
        expect(esEncolable("delete", "/insumos/3")).toBe(true);
        expect(esEncolable("get", "/empresas")).toBe(false);
        expect(esEncolable("post", "/usuarios/login")).toBe(false);
        expect(esEncolable("post", "/presencia/heartbeat")).toBe(false);
        expect(esEncolable("post", "/asistencia/ingreso")).toBe(false);
    });
    it("no guarda lecturas en vivo", () => {
        expect(esCacheable("/presencia")).toBe(false);
        expect(esCacheable("/empresas")).toBe(true);
    });
    it("describe la operación en castellano", () => {
        expect(describir("post", "/empresas")).toBe("Crear empresa");
        expect(describir("put", "/viaticos/12")).toBe("Modificar viático");
        expect(describir("patch", "/empresas/4/baja")).toBe("Cambiar empresa (baja)");
    });
});

describe("ids temporales", () => {
    it("son negativos, únicos y reconocibles", () => {
        const a = nuevoIdTemporal(); const b = nuevoIdTemporal();
        expect(a).toBeLessThan(-99); expect(a).not.toBe(b);
        expect(esIdTemporal(a)).toBe(true); expect(esIdTemporal(5)).toBe(false); expect(esIdTemporal(-1)).toBe(false);
    });
    it("se reemplazan por el real en la URL y en el JSON, sin tocar números parecidos", () => {
        expect(reemplazarId("/relevamientos/-123456/hallazgos", -123456, 88)).toBe("/relevamientos/88/hallazgos");
        expect(reemplazarId('{"idEmpresa":-123456,"otro":-1234567,"n":"x-123456"}', -123456, 9)).toBe('{"idEmpresa":9,"otro":-1234567,"n":"x-123456"}');
    });
    it("detecta un id temporal que quedó sin reemplazar", () => {
        expect(idTemporalPendiente('{"idEmpresa":-4500012}')).toBe(-4500012);
        expect(idTemporalPendiente('{"idEmpresa":7,"saldo":-5}')).toBeNull();
    });
    it("lee el id real de lo que responde el servidor", () => {
        expect(extraerIdReal({ idEmpresa: 14, nombre: "A" })).toBe(14);
        expect(extraerIdReal({ id: 3 })).toBe(3);
        expect(extraerIdReal("ok")).toBeNull();
    });
});

describe("reflejo inmediato en las listas guardadas", () => {
    const lista = [{ idEmpresa: 1, nombre: "A" }, { idEmpresa: 2, nombre: "B" }];
    it("agrega lo creado sin conexión, marcado como pendiente", () => {
        const r = aplicarCambioALectura("/empresas", lista, { metodo: "post", ruta: "/empresas", cuerpo: { nombre: "C" }, idTemporal: -777 });
        expect(r).toHaveLength(3);
        expect(r[2]).toMatchObject({ idEmpresa: -777, nombre: "C", _pendiente: true });
    });
    it("modifica y elimina por id", () => {
        const m = aplicarCambioALectura("/empresas", lista, { metodo: "put", ruta: "/empresas/2", cuerpo: { nombre: "B2" } });
        expect(m[1]).toMatchObject({ idEmpresa: 2, nombre: "B2" });
        const e = aplicarCambioALectura("/empresas", lista, { metodo: "delete", ruta: "/empresas/1", cuerpo: null });
        expect(e).toEqual([{ idEmpresa: 2, nombre: "B" }]);
    });
    it("completa lo creado con los campos que los demás registros tienen (listas, objetos) para que la pantalla no falle", () => {
        const inc = [{ idIncidente: 1, descripcion: "x", acciones: [{ id: 1 }], empresa: { idEmpresa: 1, nombre: "A" }, dias: 3 }];
        const r = aplicarCambioALectura("/incidentes", inc, { metodo: "post", ruta: "/incidentes", cuerpo: { descripcion: "nuevo", empresa: { idEmpresa: 2 } }, idTemporal: -900 });
        expect(r[1].acciones).toEqual([]);
        expect(r[1].empresa).toEqual({ idEmpresa: 2, nombre: "" });
        expect(r[1]).toMatchObject({ idIncidente: -900, descripcion: "nuevo", dias: 0, _pendiente: true });
    });
    it("sin ningún registro de ejemplo no inventa uno (se verá cuando se envíe)", () => {
        expect(aplicarCambioALectura("/incidentes", [], { metodo: "post", ruta: "/incidentes", cuerpo: { a: 1 }, idTemporal: -900 })).toBeNull();
    });
    it("no toca lecturas de otras rutas", () => {
        expect(aplicarCambioALectura("/insumos", lista, { metodo: "post", ruta: "/empresas", cuerpo: {}, idTemporal: -500 })).toBeNull();
    });
    it("adivina el campo id aunque la lista esté vacía", () => {
        expect(campoIdProbable("/empresas", [])).toBe("idEmpresa");
        expect(campoIdProbable("/categoria-insumo", [])).toBe("idCategoriaInsumo");
        expect(separarId("/empresas/5")).toEqual({ coleccion: "/empresas", id: 5 });
    });
});

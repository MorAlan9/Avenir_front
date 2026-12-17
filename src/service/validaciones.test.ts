import { describe, it, expect } from "vitest";
import {
    validarNombrePersona, validarEmail, validarTelefonoOpcional, validarContrasena,
    soloLetras, soloTelefono, soloDigitos,
} from "./validaciones";

describe("nombres", () => {
    it.each(["Ana", "José Luis", "María-Paz", "O'Brien", "Núñez"])("acepta %s", (v) => {
        expect(validarNombrePersona(v)).toBeNull();
    });
    it.each(["Ana123", "123", "Ana!", "<script>alert(1)</script>", "Robert'); DROP TABLE x;--", "", "   ", "1Ana"])(
        "rechaza %j", (v) => { expect(validarNombrePersona(v)).not.toBeNull(); });
    it("rechaza más de 60 caracteres", () => {
        expect(validarNombrePersona("a".repeat(61))).not.toBeNull();
        expect(validarNombrePersona("a".repeat(60))).toBeNull();
    });
});

describe("email", () => {
    it.each(["a@b.com", "ana.perez+x@dominio.com.ar"])("acepta %s", (v) => expect(validarEmail(v)).toBeNull());
    it.each(["sinarroba", "a@b", "@b.com", "a b@c.com", "<x>@b.com", ""])("rechaza %j", (v) =>
        expect(validarEmail(v)).not.toBeNull());
});

describe("teléfono", () => {
    it("es opcional", () => expect(validarTelefonoOpcional("")).toBeNull());
    it.each(["1155556666", "+54 9 11 5555-6666", "(011) 4444-5555"])("acepta %s", (v) =>
        expect(validarTelefonoOpcional(v)).toBeNull());
    it.each(["abc", "12ab34", "11-5555-<x>"])("rechaza %s", (v) => expect(validarTelefonoOpcional(v)).not.toBeNull());
});

describe("contraseña", () => {
    it("acepta letras + números de 8+", () => expect(validarContrasena("clave1234")).toBeNull());
    it.each(["corta1", "12345678", "soloLetras", ""])("rechaza %j", (v) => expect(validarContrasena(v)).not.toBeNull());
    it("rechaza más de 128", () => expect(validarContrasena("a1".repeat(70))).not.toBeNull());
});

describe("filtros mientras se escribe", () => {
    it("soloLetras saca números y símbolos", () => expect(soloLetras("Ana123<b>")).toBe("Anab"));
    it("soloTelefono saca letras", () => expect(soloTelefono("11-abc-5555")).toBe("11--5555"));
    it("soloDigitos saca todo lo que no es número y limita el largo", () => {
        expect(soloDigitos("12a3-4")).toBe("1234");
        expect(soloDigitos("1".repeat(20), 5)).toBe("11111");
    });
});

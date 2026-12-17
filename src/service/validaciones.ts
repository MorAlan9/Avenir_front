// Reglas de entrada del front. Espejo de ValidadorEntrada del backend (que es quien manda):
// acá solo se avisa antes, para que la persona no espere una respuesta del servidor.

const NOMBRE = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const TELEFONO = /^\+?[0-9(][0-9 ()-]{5,19}$/;

/** Devuelve el mensaje de error, o null si es válido. */
export function validarNombrePersona(valor: string, etiqueta = "nombre"): string | null {
    const v = (valor ?? "").trim();
    if (!v) return `El ${etiqueta} es obligatorio.`;
    if (v.length > 60) return `El ${etiqueta} no puede superar 60 caracteres.`;
    if (!NOMBRE.test(v)) return `El ${etiqueta} solo puede contener letras (sin números ni símbolos).`;
    return null;
}

export function validarEmail(valor: string): string | null {
    const v = (valor ?? "").trim();
    if (!v) return "El email es obligatorio.";
    if (v.length > 120 || !EMAIL.test(v)) return "El email no tiene un formato válido.";
    return null;
}

export function validarTelefonoOpcional(valor: string): string | null {
    const v = (valor ?? "").trim();
    if (!v) return null;
    return TELEFONO.test(v) ? null : "El teléfono solo puede contener números (y + ( ) - espacio).";
}

export function validarContrasena(valor: string): string | null {
    if (!valor || valor.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
    if (valor.length > 128) return "La contraseña no puede superar 128 caracteres.";
    if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) return "La contraseña debe combinar letras y números.";
    return null;
}

/** Para usar en onChange de un campo de nombre: descarta números y símbolos mientras se escribe. */
export function soloLetras(valor: string): string {
    return valor.replace(/[^\p{L}\p{M}' .-]/gu, "").slice(0, 60);
}

/** Para campos de teléfono: descarta letras mientras se escribe. */
export function soloTelefono(valor: string): string {
    return valor.replace(/[^0-9+() -]/g, "").slice(0, 20);
}

/** Para campos numéricos (cantidades, horas): descarta todo lo que no sea dígito. */
export function soloDigitos(valor: string, maxLargo = 9): string {
    return valor.replace(/\D/g, "").slice(0, maxLargo);
}

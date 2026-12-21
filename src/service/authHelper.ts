interface UsuarioSesion {
    username?: string;
    rol?: string;
    permisos?: string[];
}

export const tienePermiso = (permisoBuscado: string): boolean => {
    try {
        const usuarioStorage = localStorage.getItem("usuario");
        if (!usuarioStorage) return false;

        const usuario: UsuarioSesion = JSON.parse(usuarioStorage);

        const rolUsuario = usuario.rol ? usuario.rol.trim().toUpperCase() : "";

        if (rolUsuario === "ADMINISTRADOR") {
            return true;
        }

        const permisos: string[] = usuario.permisos || [];
        return permisos.includes(permisoBuscado);
    } catch (error) {
        console.error("Error al evaluar permisos:", error);
        return false;
    }
};

interface SesionServidor {
    rol?: string;
    permisos?: string[];
    nombre?: string;
    apellido?: string;
}

/**
 * Compara la sesion guardada al iniciar con la que el servidor tiene hoy. Devuelve la sesion nueva si cambio el rol o
 * los permisos (por ejemplo, alguien tildo un permiso en Roles), y null si no hay nada que actualizar.
 * No toca nada mientras un administrador esta simulando otro rol: ahi el rol guardado es a proposito distinto.
 */
export const calcularSesionActualizada = (
    guardada: UsuarioSesion & { nombre?: string; apellido?: string },
    rolOriginal: string,
    servidor: SesionServidor,
): (UsuarioSesion & { nombre?: string; apellido?: string }) | null => {
    const rolServidor = (servidor.rol || "").trim().toUpperCase();
    if (!rolServidor) return null;
    const rolGuardado = (guardada.rol || "").trim().toUpperCase();
    const simulando = rolOriginal.trim().toUpperCase() === "ADMINISTRADOR" && rolGuardado !== "" && rolGuardado !== rolServidor;
    if (simulando) return null;

    const permisosNuevos = [...(servidor.permisos || [])].sort();
    const permisosViejos = [...(guardada.permisos || [])].sort();
    const mismosPermisos = permisosNuevos.length === permisosViejos.length && permisosNuevos.every((p, i) => p === permisosViejos[i]);
    if (rolGuardado === rolServidor && mismosPermisos) return null;

    return {
        ...guardada,
        rol: rolServidor,
        permisos: servidor.permisos || [],
        nombre: servidor.nombre ?? guardada.nombre,
        apellido: servidor.apellido ?? guardada.apellido,
    };
};

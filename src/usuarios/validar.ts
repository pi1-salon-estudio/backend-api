import { AppError } from '../errors/app-error.js'

// Palabras de letras (con tilde y ñ), números o guion bajo, separadas por un espacio.
// Empieza con letra. «JHOnnier Becerra» vale; «  Ana   Ruiz » se guarda como «Ana Ruiz».
const NOMBRE_USUARIO = /^\p{L}[\p{L}\p{N}_]*(?: [\p{L}\p{N}_]+)*$/u
const LARGO_USUARIO_MINIMO = 3
const LARGO_USUARIO_MAXIMO = 30
export const AYUDA_NOMBRE_USUARIO =
  'Usa de 3 a 30 caracteres: empieza con una letra y sigue con letras, números, guion bajo o espacios entre palabras.'

// Quita los espacios de los extremos y deja uno solo entre palabras.
export function normalizarNombreUsuario(valor: string): string {
  return valor.trim().replace(/\s+/gu, ' ')
}

export function esNombreUsuarioValido(nombreUsuario: string): boolean {
  return (
    nombreUsuario.length >= LARGO_USUARIO_MINIMO &&
    nombreUsuario.length <= LARGO_USUARIO_MAXIMO &&
    NOMBRE_USUARIO.test(nombreUsuario)
  )
}
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LARGA_MINIMA = 8

export interface RegistroCorreo {
  nombres: string
  apellidos: string
  nombreUsuario: string
  avatar: string
  correo: string
  contrasena: string
}

export interface CambioPerfil {
  nombres: string
  apellidos: string
  avatar: string
  nombreUsuario: string
  correo: string
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

function datosInvalidos(campos: Record<string, string>): AppError {
  return new AppError(400, 'DATOS_INVALIDOS', 'Revisa los campos marcados.', { campos })
}

function revisarNombre(valor: string, etiqueta: string, campos: Record<string, string>, clave: string): void {
  if (!valor) campos[clave] = `Escribe ${etiqueta}.`
  else if (valor.length > 80) campos[clave] = `${etiqueta} no puede pasar de 80 caracteres.`
}

export function leerRegistro(entrada: unknown): RegistroCorreo {
  if (!esObjeto(entrada)) throw datosInvalidos({ formulario: 'Faltan los datos del registro.' })

  const campos: Record<string, string> = {}
  const nombres = texto(entrada.nombres)
  const apellidos = texto(entrada.apellidos)
  const nombreUsuario = normalizarNombreUsuario(texto(entrada.nombreUsuario))
  const avatar = texto(entrada.avatar)
  const correo = texto(entrada.correo).toLowerCase()
  const contrasena = typeof entrada.contrasena === 'string' ? entrada.contrasena : ''

  revisarNombre(nombres, 'tus nombres', campos, 'nombres')
  revisarNombre(apellidos, 'tus apellidos', campos, 'apellidos')
  if (!nombreUsuario) campos.nombreUsuario = 'Elige un nombre de usuario.'
  else if (!esNombreUsuarioValido(nombreUsuario)) {
    campos.nombreUsuario =
      AYUDA_NOMBRE_USUARIO
  }
  if (!avatar) campos.avatar = 'Elige un avatar.'
  else if (avatar.length > 2000) campos.avatar = 'El avatar es demasiado largo.'
  if (!correo || !CORREO.test(correo) || correo.length > 320) {
    campos.correo = 'Escribe un correo válido.'
  }
  if (contrasena.length < LARGA_MINIMA) {
    campos.contrasena = 'La contraseña debe tener al menos 8 caracteres.'
  } else if (contrasena.length > 64) {
    campos.contrasena = 'La contraseña no puede pasar de 64 caracteres.'
  }

  if (Object.keys(campos).length > 0) throw datosInvalidos(campos)
  return { nombres, apellidos, nombreUsuario, avatar, correo, contrasena }
}

export function leerNombreUsuario(entrada: unknown): string {
  if (!esObjeto(entrada)) throw datosInvalidos({ nombreUsuario: 'Elige un nombre de usuario.' })
  const nombreUsuario = normalizarNombreUsuario(texto(entrada.nombreUsuario))
  if (!esNombreUsuarioValido(nombreUsuario)) {
    throw datosInvalidos({
      nombreUsuario:
        AYUDA_NOMBRE_USUARIO,
    })
  }
  return nombreUsuario
}

export function leerCambioPerfil(entrada: unknown): CambioPerfil {
  if (!esObjeto(entrada)) throw datosInvalidos({ formulario: 'Faltan los datos del perfil.' })
  if ('contrasena' in entrada) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'La contraseña no se cambia desde el perfil.')
  }

  const campos: Record<string, string> = {}
  const nombres = texto(entrada.nombres)
  const apellidos = texto(entrada.apellidos)
  const avatar = texto(entrada.avatar)
  const nombreUsuario = normalizarNombreUsuario(texto(entrada.nombreUsuario))
  const correo = texto(entrada.correo).toLowerCase()

  revisarNombre(nombres, 'tus nombres', campos, 'nombres')
  revisarNombre(apellidos, 'tus apellidos', campos, 'apellidos')
  if (!avatar) campos.avatar = 'Elige un avatar.'
  else if (avatar.length > 2000) campos.avatar = 'El avatar es demasiado largo.'
  if (!esNombreUsuarioValido(nombreUsuario)) {
    campos.nombreUsuario =
      AYUDA_NOMBRE_USUARIO
  }
  if (!correo || !CORREO.test(correo) || correo.length > 320) {
    campos.correo = 'Escribe un correo válido.'
  }

  if (Object.keys(campos).length > 0) throw datosInvalidos(campos)
  return { nombres, apellidos, avatar, nombreUsuario, correo }
}

export function claveDeUsuario(nombreUsuario: string): string {
  return nombreUsuario.toLocaleLowerCase('es-CO')
}

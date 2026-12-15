import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors/app-error.js'

export interface OpcionesLimite {
  ventanaMs: number
  maximo: number
  mensaje: string
  ahora?: () => number
}

interface Cuenta {
  inicio: number
  usadas: number
}

// Límite por IP en una ventana fija. Vive en memoria: alcanza para un solo contenedor
// en Render. Si un día hay varias instancias, cada una cuenta por su lado.
export function limitarPeticiones(opciones: OpcionesLimite) {
  const ahora = opciones.ahora ?? Date.now
  const cuentas = new Map<string, Cuenta>()
  let ultimaLimpieza = ahora()

  return function limitar(req: Request, res: Response, next: NextFunction): void {
    const momento = ahora()
    // Cada ventana se borran las IP vencidas, para que el mapa no crezca sin fin.
    if (momento - ultimaLimpieza >= opciones.ventanaMs) {
      for (const [clave, cuenta] of cuentas) {
        if (momento - cuenta.inicio >= opciones.ventanaMs) cuentas.delete(clave)
      }
      ultimaLimpieza = momento
    }

    const clave = req.ip ?? 'desconocida'
    let cuenta = cuentas.get(clave)
    if (!cuenta || momento - cuenta.inicio >= opciones.ventanaMs) {
      cuenta = { inicio: momento, usadas: 0 }
      cuentas.set(clave, cuenta)
    }
    cuenta.usadas += 1

    if (cuenta.usadas > opciones.maximo) {
      const segundos = Math.max(1, Math.ceil((cuenta.inicio + opciones.ventanaMs - momento) / 1000))
      res.setHeader('Retry-After', String(segundos))
      next(new AppError(429, 'DEMASIADAS_PETICIONES', opciones.mensaje))
      return
    }
    next()
  }
}

// Toda la API: 120 peticiones por minuto por IP. Una persona usando el panel y la sala
// queda muy por debajo; un script que repite peticiones no.
export const limiteGeneral = limitarPeticiones({
  ventanaMs: 60_000,
  maximo: 120,
  mensaje: 'Hiciste muchas peticiones seguidas. Espera un momento y vuelve a intentar.',
})

// Crear cuentas con correo: 10 cada 15 minutos por IP.
export const limiteRegistro = limitarPeticiones({
  ventanaMs: 15 * 60_000,
  maximo: 10,
  mensaje: 'Se intentó crear muchas cuentas desde esta conexión. Espera unos minutos.',
})

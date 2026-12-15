import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors/app-error.js'

// Manejador central de errores. Nunca envía al cliente detalles internos
// (stack, mensajes de Firestore): esos quedan solo en los logs del servidor.
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    if (error.status >= 500) console.error(`[${error.codigo}]`, error.cause ?? error)
    res.status(error.status).json({
      error: {
        codigo: error.codigo,
        mensaje: error.message,
        ...(error.campos ? { campos: error.campos } : {}),
      },
    })
    return
  }

  // express.json() marca así el cuerpo que no es JSON o que pasa del tamaño permitido.
  // Es un error de quien envía, no del servidor.
  const tipo = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined
  if (tipo === 'entity.parse.failed') {
    res.status(400).json({
      error: { codigo: 'DATOS_INVALIDOS', mensaje: 'Los datos enviados no tienen un formato válido.' },
    })
    return
  }
  if (tipo === 'entity.too.large') {
    res.status(413).json({
      error: { codigo: 'DATOS_MUY_GRANDES', mensaje: 'Los datos enviados son demasiado grandes.' },
    })
    return
  }

  console.error('[ERROR_INTERNO]', error)
  res.status(500).json({
    error: {
      codigo: 'ERROR_INTERNO',
      mensaje: 'Algo salió mal de nuestro lado. Intenta de nuevo más tarde.',
    },
  })
}

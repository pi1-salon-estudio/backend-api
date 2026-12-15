import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { NextFunction, Request, Response } from 'express'
import { errorHandler } from './error-handler.js'

function responder(error: unknown) {
  let estado = 0
  let cuerpo: unknown
  const res = {
    status(codigo: number) {
      estado = codigo
      return this
    },
    json(datos: unknown) {
      cuerpo = datos
    },
  } as unknown as Response
  const original = console.error
  console.error = () => {}
  try {
    errorHandler(error, {} as Request, res, (() => {}) as NextFunction)
  } finally {
    console.error = original
  }
  return { estado, cuerpo }
}

describe('errorHandler', () => {
  it('responde 400 a un JSON mal formado, sin detalles internos', () => {
    const error = Object.assign(new SyntaxError('Unexpected token m in JSON at position 1'), {
      type: 'entity.parse.failed',
      status: 400,
    })
    const { estado, cuerpo } = responder(error)
    assert.equal(estado, 400)
    assert.deepEqual(cuerpo, {
      error: { codigo: 'DATOS_INVALIDOS', mensaje: 'Los datos enviados no tienen un formato válido.' },
    })
  })

  it('responde 413 a un cuerpo demasiado grande', () => {
    const error = Object.assign(new Error('request entity too large'), { type: 'entity.too.large', status: 413 })
    assert.equal(responder(error).estado, 413)
  })

  it('un error inesperado responde 500 con el texto genérico', () => {
    const { estado, cuerpo } = responder(new Error('Firestore: detalle interno'))
    assert.equal(estado, 500)
    assert.equal(JSON.stringify(cuerpo).includes('Firestore'), false)
  })
})

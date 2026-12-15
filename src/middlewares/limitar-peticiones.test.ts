import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors/app-error.js'
import { limitarPeticiones } from './limitar-peticiones.js'

function pedir(limitar: ReturnType<typeof limitarPeticiones>, ip: string, cloudflare?: string) {
  const encabezados: Record<string, string> = {}
  let error: unknown
  const res = { setHeader: (nombre: string, valor: string) => (encabezados[nombre] = valor) } as unknown as Response
  const req = { ip, header: (nombre: string) => (nombre === 'cf-connecting-ip' ? cloudflare : undefined) } as unknown as Request
  limitar(req, res, ((e?: unknown) => (error = e)) as NextFunction)
  return { error, encabezados }
}

describe('limitarPeticiones', () => {
  it('deja pasar hasta el máximo y responde 429 con Retry-After después', () => {
    let reloj = 0
    const limitar = limitarPeticiones({ ventanaMs: 10_000, maximo: 2, mensaje: 'Espera.', ahora: () => reloj })
    assert.equal(pedir(limitar, '1.1.1.1').error, undefined)
    assert.equal(pedir(limitar, '1.1.1.1').error, undefined)
    reloj = 4_000
    const tercera = pedir(limitar, '1.1.1.1')
    assert.ok(tercera.error instanceof AppError)
    assert.equal(tercera.error.status, 429)
    assert.equal(tercera.error.codigo, 'DEMASIADAS_PETICIONES')
    assert.equal(tercera.encabezados['Retry-After'], '6')
  })

  it('cuenta cada IP por separado', () => {
    const limitar = limitarPeticiones({ ventanaMs: 10_000, maximo: 1, mensaje: 'Espera.', ahora: () => 0 })
    assert.equal(pedir(limitar, '1.1.1.1').error, undefined)
    assert.equal(pedir(limitar, '2.2.2.2').error, undefined)
  })

  it('vuelve a dejar pasar cuando termina la ventana', () => {
    let reloj = 0
    const limitar = limitarPeticiones({ ventanaMs: 10_000, maximo: 1, mensaje: 'Espera.', ahora: () => reloj })
    pedir(limitar, '1.1.1.1')
    assert.ok(pedir(limitar, '1.1.1.1').error instanceof AppError)
    reloj = 10_000
    assert.equal(pedir(limitar, '1.1.1.1').error, undefined)
  })

  it('detrás de Cloudflare cuenta a la persona aunque cambie la IP del borde', () => {
    const limitar = limitarPeticiones({ ventanaMs: 10_000, maximo: 1, mensaje: 'Espera.', ahora: () => 0 })
    assert.equal(pedir(limitar, '172.70.1.1', '181.50.2.3').error, undefined)
    assert.ok(pedir(limitar, '172.70.9.9', '181.50.2.3').error instanceof AppError)
  })
})

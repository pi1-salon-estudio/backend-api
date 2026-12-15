import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AppError } from '../errors/app-error.js'
import { claveDeUsuario, esNombreUsuarioValido, leerNombreUsuario, normalizarNombreUsuario } from './validar.js'

describe('nombre de usuario', () => {
  it('acepta espacios entre palabras', () => {
    assert.equal(esNombreUsuarioValido('JHOnnier Becerra'), true)
    assert.equal(esNombreUsuarioValido('Ana Ruiz 2'), true)
  })

  it('sigue aceptando los nombres de antes', () => {
    assert.equal(esNombreUsuarioValido('JhonnierB'), true)
    assert.equal(esNombreUsuarioValido('ana_ruiz'), true)
  })

  it('acepta tildes y ñ', () => {
    assert.equal(esNombreUsuarioValido('José Peña'), true)
  })

  it('deja un solo espacio y quita los de los extremos', () => {
    assert.equal(normalizarNombreUsuario('  Ana    Ruiz  '), 'Ana Ruiz')
    assert.equal(leerNombreUsuario({ nombreUsuario: '  Ana    Ruiz  ' }), 'Ana Ruiz')
  })

  it('rechaza lo que no empieza con letra, los símbolos y los largos fuera de 3 a 30', () => {
    for (const malo of ['1Ana', '_ana', 'Ana-Ruiz', 'Ana.Ruiz', 'Ab', 'a'.repeat(31)]) {
      assert.equal(esNombreUsuarioValido(malo), false, malo)
    }
    assert.equal(esNombreUsuarioValido('a'.repeat(30)), true)
  })

  it('responde 400 con la ayuda nueva', () => {
    assert.throws(
      () => leerNombreUsuario({ nombreUsuario: 'Ana-Ruiz' }),
      (error: unknown) => error instanceof AppError && error.status === 400 && /espacios/.test(error.campos?.nombreUsuario ?? ''),
    )
  })

  it('la clave de unicidad no distingue mayúsculas, pero sí los espacios', () => {
    assert.equal(claveDeUsuario('JHOnnier Becerra'), claveDeUsuario('jhonnier becerra'))
    assert.notEqual(claveDeUsuario('Jhonnier Becerra'), claveDeUsuario('JhonnierBecerra'))
  })
})

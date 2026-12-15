import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import cors from 'cors'
import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { parse } from 'yaml'
import { env } from './config/env.js'
import { errorHandler } from './middlewares/error-handler.js'
import { limiteGeneral } from './middlewares/limitar-peticiones.js'
import { notFound } from './middlewares/not-found.js'
import { router } from './routes/index.js'

const contrato = parse(readFileSync(resolve('docs/openapi.yaml'), 'utf8'))

export const app = express()

app.disable('x-powered-by')
// Render pone un proxy delante: sin esto, req.ip sería la del proxy y el límite
// contaría a todas las personas como una sola.
app.set('trust proxy', 1)
app.use(cors({ origin: env.corsOrigins }))
app.use(express.json({ limit: '20kb' }))

app.use('/docs', swaggerUi.serve, swaggerUi.setup(contrato))
// /health y /docs quedan fuera del límite: Render consulta /health seguido.
app.use('/api/v1', limiteGeneral)
app.use(router)

app.use(notFound)
app.use(errorHandler)

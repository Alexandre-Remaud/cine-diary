import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.stubEnv('TMDB_API_KEY', 'test-key')
const { createApp } = await import('./app')

let dir: string
let app: ReturnType<typeof createApp>

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'cinediary-front-'))
  mkdirSync(path.join(dir, 'assets'))
  writeFileSync(path.join(dir, 'index.html'), '<title>Déjà vu</title>')
  writeFileSync(path.join(dir, 'assets/main-abc.js'), 'let a')
  app = createApp(dir)
})

afterAll(() => rmSync(dir, { recursive: true }))

describe('front-end', () => {
  it.each(['/', '/journal', '/movie/27205?x=1'])(
    'gets the page at %s, never cached',
    async (url) => {
      const res = await request(app).get(url)
      expect(res.status).toBe(200)
      expect(res.text).toContain('Déjà vu')
      expect(res.headers['cache-control']).toBe('no-cache')
    },
  )

  it('keeps the shared recaps out of the search engines', async () => {
    expect((await request(app).get('/bilan/abc')).headers['x-robots-tag']).toBe('noindex')
    expect((await request(app).get('/')).headers).not.toHaveProperty('x-robots-tag')
  })

  it('keeps the built files for good, and does not hide a missing one', async () => {
    const found = await request(app).get('/assets/main-abc.js')
    expect(found.headers['cache-control']).toBe('public, max-age=31536000, immutable')
    expect((await request(app).get('/assets/main-old.js')).status).toBe(404)
  })

  it('is left to Vite in development', async () => {
    expect((await request(createApp()).get('/')).status).toBe(404)
  })
})

describe('API', () => {
  it('says that it is up', async () => {
    const res = await request(app).get('/api/health')
    expect(res.body).toEqual({ status: 'ok' })
    expect(res.headers).toMatchObject({
      'content-security-policy': expect.stringContaining("default-src 'self'"),
      'x-content-type-options': 'nosniff',
    })
    expect(res.headers).not.toHaveProperty('x-powered-by')
  })

  it('says which version runs', async () => {
    vi.stubEnv('APP_VERSION', 'abc')
    const res = await request(app).get('/api/health')
    vi.unstubAllEnvs()
    expect(res.body).toEqual({ status: 'ok', version: 'abc' })
  })

  it('answers in JSON to an unknown route, not with the page', async () => {
    const res = await request(app).get('/api/nothing')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Ressource introuvable')
  })

  it('blames the sender for a body that is not JSON', async () => {
    const res = await request(app).post('/api/auth/login').type('json').send('{oops')
    expect(res.status).toBe(400)
  })
})

it('limits each visitor behind the proxy, whatever address they claim', async () => {
  // The proxy adds the address it sees at the end
  const login = (forwardedFor: string) =>
    request(app).post('/api/auth/login').set('X-Forwarded-For', forwardedFor).send({})
  for (let i = 0; i < 5; i++) await login(`1.1.1.${i}, 203.0.113.7`)

  expect((await login('1.1.1.9, 203.0.113.7')).status).toBe(429)
  expect((await login('203.0.113.8')).status).toBe(400)
})

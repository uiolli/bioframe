import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'

const SOMA = {
  height_cm: 180, weight_kg: 78, triceps_mm: 9, subscapular_mm: 10, suprailiac_mm: 8, calf_mm: 6,
  humerus_cm: 7, femur_cm: 9.8, arm_circ_cm: 35, calf_circ_cm: 38,
}
/** Un corpo valido per ogni tipo di misura. */
const BODIES: Record<string, object> = {
  somatotype: SOMA,
  'body-composition': { height_cm: 180, weight_kg: 81 },
  dexa: { bmc_kg: 2.9 },
  strength: { body_weight_kg: 80, squat_1rm_kg: 160 },
  endurance: { test_type: 'cooper', test_value: 2400 },
  flexibility: { sit_reach_cm: 5 },
  speed: { sprint_30m_s: 4.2 },
  anthropometry: { waist_cm: 80 },
  wellness: { sleep_quality: 4 },
  running: { dist_10km_s: 2700 },
  'strongfirst-test-sfg1': { snatch_reps: 100 },
  'strongfirst-test-sfg2': { snatch_pass: 1 },
  'strongfirst-ss': { kb_weight_kg: 32 },
  'strongfirst-etk': { kb_weight_kg: 24 },
  'strongfirst-pm': { kb_weight_kg: 24 },
}

let app: ReturnType<typeof appAs>
let id: number
beforeEach(async () => {
  app = appAs(initDb(':memory:'))
  id = (await request(app).post('/api/athletes').send({ name: 'Anna' })).body.id
})

describe.each(Object.entries(BODIES))('%s', (domain, body) => {
  const url = (athlete: number = id) => `/api/athletes/${athlete}/${domain}`

  it('crea, elenca, modifica ed elimina', async () => {
    const created = await request(app).post(url()).send({ ...body, date: '2026-01-10' })
    expect(created.status).toBe(201)
    const put = await request(app).put(`${url()}/${created.body.id}`).send({ ...body, date: '2026-01-11' })
    expect(put.status).toBe(200)
    expect((await request(app).get(url())).body).toEqual([put.body])
    expect((await request(app).delete(`${url()}/${created.body.id}`)).status).toBe(204)
    expect((await request(app).get(url())).body).toEqual([])
    expect((await request(app).put(`${url()}/${created.body.id}`).send({ ...body, date: '2026-01-11' })).status).toBe(404)
  })

  it.each(['', '10/01/2026', '2026-02-30', '2026-13-01'])('rifiuta la data "%s"', async date => {
    const res = await request(app).post(url()).send({ ...body, date })
    expect(res.status).toBe(400)
    expect(res.body.error.fieldErrors.date).toBeDefined()
  })

  it('rifiuta una misura senza alcun valore', async () => {
    expect((await request(app).post(url()).send({ date: '2026-01-10', notes: 'solo una nota' })).status).toBe(400)
  })

  it('risponde 404 se l’atleta non esiste', async () => {
    expect((await request(app).post(url(999)).send({ ...body, date: '2026-01-10' })).status).toBe(404)
    expect((await request(app).get(url(999))).status).toBe(404)
  })

  it('a parità di data mette prima l’ultima inserita', async () => {
    const a = await request(app).post(url()).send({ ...body, date: '2026-01-10' })
    const b = await request(app).post(url()).send({ ...body, date: '2026-01-10' })
    expect((await request(app).get(url())).body.map((m: { id: number }) => m.id)).toEqual([b.body.id, a.body.id])
  })
})

describe('valori calcolati', () => {
  const post = (domain: string, d: object) => request(app).post(`/api/athletes/${id}/${domain}`).send({ date: '2026-01-10', ...d })

  it('forza: carichi relativi al peso', async () => {
    expect((await post('strength', { body_weight_kg: 80, squat_1rm_kg: 160, bench_1rm_kg: 100 })).body)
      .toMatchObject({ squat_rel: 2, bench_rel: 1.25, deadlift_rel: null })
  })
  it('composizione: BMI', async () => {
    expect((await post('body-composition', { height_cm: 180, weight_kg: 81 })).body.bmi).toBe(25)
  })
  it('velocità: conserva il peso usato per i watt', async () => {
    const { body } = await post('speed', { body_weight_kg: 75, vertical_jump_cm: 60 })
    expect(body.body_weight_kg).toBe(75)
    expect(body.watts_estimated).toBeCloseTo(1261.5, 0)
  })
  it('velocità: il peso non è obbligatorio, senza peso i watt restano vuoti', async () => {
    const res = await post('speed', { vertical_jump_cm: 60 })
    expect(res.status).toBe(201)
    expect(res.body.watts_estimated).toBeNull()
  })
  it.each([
    ['cooper', 2.4], ['cooper', 500], ['cooper', 6000], ['beep', 0.5], ['beep', 25], ['manual', 5], ['manual', 150],
  ])('resistenza: rifiuta %s = %d', async (test_type, test_value) => {
    const res = await post('endurance', { test_type, test_value })
    expect(res.status).toBe(400)
    expect(res.body.error.fieldErrors.test_value).toBeDefined()
  })
})

describe('errori', () => {
  it('un corpo illeggibile dà un messaggio in italiano senza dettagli interni', async () => {
    const res = await request(app).post('/api/athletes').set('Content-Type', 'application/json').send('{"name":')
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Richiesta non valida')
  })
  it('un errore imprevisto non mostra dettagli interni', async () => {
    const db = initDb(':memory:')
    const broken = appAs(db)
    db.exec('ALTER TABLE athletes RENAME TO altrove')
    const res = await request(broken).get('/api/athletes')
    expect(res.status).toBe(500)
    expect(res.body.error).toBe('Errore interno di BioFrame. Riprova.')
  })
})

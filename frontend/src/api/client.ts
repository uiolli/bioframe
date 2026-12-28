import type {
  Athlete, NewAthlete,
  SomatotypeMeasurement, NewSomatotypeMeasurement,
  BodyCompositionMeasurement, NewBodyCompositionMeasurement,
  DexaMeasurement, NewDexaMeasurement,
  StrengthMeasurement, NewStrengthMeasurement,
  EnduranceMeasurement, NewEnduranceMeasurement,
  FlexibilityMeasurement, NewFlexibilityMeasurement,
  SpeedMeasurement, NewSpeedMeasurement,
  AnthropometryMeasurement, NewAnthropometryMeasurement,
  WellnessMeasurement, NewWellnessMeasurement,
  RunningMeasurement, NewRunningMeasurement,
  StrongfirstTestSfg1, NewStrongfirstTestSfg1,
  StrongfirstTestSfg2, NewStrongfirstTestSfg2,
  StrongfirstSs, NewStrongfirstSs,
  StrongfirstEtk, NewStrongfirstEtk,
  StrongfirstPm, NewStrongfirstPm,
} from '@shared/types'
import { describeApiError } from '../lib/apiError'

const BASE = 'http://localhost:3001'

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (res.status === 204) return undefined as T
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ? describeApiError(data.error) : `HTTP ${res.status}`)
  return data
}

export const api = {
  athletes: {
    list: () => req<Athlete[]>('/api/athletes'),
    get: (id: number) => req<Athlete>(`/api/athletes/${id}`),
    create: (d: NewAthlete) => req<Athlete>('/api/athletes', { method: 'POST', body: JSON.stringify(d) }),
    update: (id: number, d: Partial<NewAthlete>) => req<Athlete>(`/api/athletes/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (id: number) => req<void>(`/api/athletes/${id}`, { method: 'DELETE' }),
  },
  somatotype: {
    list: (aid: number) => req<SomatotypeMeasurement[]>(`/api/athletes/${aid}/somatotype`),
    create: (aid: number, d: NewSomatotypeMeasurement) => req<SomatotypeMeasurement>(`/api/athletes/${aid}/somatotype`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewSomatotypeMeasurement) => req<SomatotypeMeasurement>(`/api/athletes/${aid}/somatotype/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/somatotype/${id}`, { method: 'DELETE' }),
  },
  bodyComposition: {
    list: (aid: number) => req<BodyCompositionMeasurement[]>(`/api/athletes/${aid}/body-composition`),
    create: (aid: number, d: NewBodyCompositionMeasurement) => req<BodyCompositionMeasurement>(`/api/athletes/${aid}/body-composition`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewBodyCompositionMeasurement) => req<BodyCompositionMeasurement>(`/api/athletes/${aid}/body-composition/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/body-composition/${id}`, { method: 'DELETE' }),
  },
  dexa: {
    list: (aid: number) => req<DexaMeasurement[]>(`/api/athletes/${aid}/dexa`),
    create: (aid: number, d: NewDexaMeasurement) => req<DexaMeasurement>(`/api/athletes/${aid}/dexa`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewDexaMeasurement) => req<DexaMeasurement>(`/api/athletes/${aid}/dexa/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/dexa/${id}`, { method: 'DELETE' }),
  },
  strength: {
    list: (aid: number) => req<StrengthMeasurement[]>(`/api/athletes/${aid}/strength`),
    create: (aid: number, d: NewStrengthMeasurement) => req<StrengthMeasurement>(`/api/athletes/${aid}/strength`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrengthMeasurement) => req<StrengthMeasurement>(`/api/athletes/${aid}/strength/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strength/${id}`, { method: 'DELETE' }),
  },
  endurance: {
    list: (aid: number) => req<EnduranceMeasurement[]>(`/api/athletes/${aid}/endurance`),
    create: (aid: number, d: NewEnduranceMeasurement) => req<EnduranceMeasurement>(`/api/athletes/${aid}/endurance`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewEnduranceMeasurement) => req<EnduranceMeasurement>(`/api/athletes/${aid}/endurance/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/endurance/${id}`, { method: 'DELETE' }),
  },
  flexibility: {
    list: (aid: number) => req<FlexibilityMeasurement[]>(`/api/athletes/${aid}/flexibility`),
    create: (aid: number, d: NewFlexibilityMeasurement) => req<FlexibilityMeasurement>(`/api/athletes/${aid}/flexibility`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewFlexibilityMeasurement) => req<FlexibilityMeasurement>(`/api/athletes/${aid}/flexibility/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/flexibility/${id}`, { method: 'DELETE' }),
  },
  speed: {
    list: (aid: number) => req<SpeedMeasurement[]>(`/api/athletes/${aid}/speed`),
    create: (aid: number, d: NewSpeedMeasurement) => req<SpeedMeasurement>(`/api/athletes/${aid}/speed`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewSpeedMeasurement) => req<SpeedMeasurement>(`/api/athletes/${aid}/speed/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/speed/${id}`, { method: 'DELETE' }),
  },
  anthropometry: {
    list: (aid: number) => req<AnthropometryMeasurement[]>(`/api/athletes/${aid}/anthropometry`),
    create: (aid: number, d: NewAnthropometryMeasurement) => req<AnthropometryMeasurement>(`/api/athletes/${aid}/anthropometry`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewAnthropometryMeasurement) => req<AnthropometryMeasurement>(`/api/athletes/${aid}/anthropometry/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/anthropometry/${id}`, { method: 'DELETE' }),
  },
  wellness: {
    list: (aid: number) => req<WellnessMeasurement[]>(`/api/athletes/${aid}/wellness`),
    create: (aid: number, d: NewWellnessMeasurement) => req<WellnessMeasurement>(`/api/athletes/${aid}/wellness`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewWellnessMeasurement) => req<WellnessMeasurement>(`/api/athletes/${aid}/wellness/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/wellness/${id}`, { method: 'DELETE' }),
  },
  running: {
    list:   (aid: number) => req<RunningMeasurement[]>(`/api/athletes/${aid}/running`),
    create: (aid: number, d: NewRunningMeasurement) =>
      req<RunningMeasurement>(`/api/athletes/${aid}/running`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewRunningMeasurement) =>
      req<RunningMeasurement>(`/api/athletes/${aid}/running/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) =>
      req<void>(`/api/athletes/${aid}/running/${id}`, { method: 'DELETE' }),
  },
  strongfirstTestSfg1: {
    list:   (aid: number) => req<StrongfirstTestSfg1[]>(`/api/athletes/${aid}/strongfirst-test-sfg1`),
    create: (aid: number, d: NewStrongfirstTestSfg1) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstTestSfg1) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'DELETE' }),
  },
  strongfirstTestSfg2: {
    list:   (aid: number) => req<StrongfirstTestSfg2[]>(`/api/athletes/${aid}/strongfirst-test-sfg2`),
    create: (aid: number, d: NewStrongfirstTestSfg2) => req<StrongfirstTestSfg2>(`/api/athletes/${aid}/strongfirst-test-sfg2`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstTestSfg2) => req<StrongfirstTestSfg2>(`/api/athletes/${aid}/strongfirst-test-sfg2/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-test-sfg2/${id}`, { method: 'DELETE' }),
  },
  strongfirstSs: {
    list:   (aid: number) => req<StrongfirstSs[]>(`/api/athletes/${aid}/strongfirst-ss`),
    create: (aid: number, d: NewStrongfirstSs) => req<StrongfirstSs>(`/api/athletes/${aid}/strongfirst-ss`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstSs) => req<StrongfirstSs>(`/api/athletes/${aid}/strongfirst-ss/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-ss/${id}`, { method: 'DELETE' }),
  },
  strongfirstEtk: {
    list:   (aid: number) => req<StrongfirstEtk[]>(`/api/athletes/${aid}/strongfirst-etk`),
    create: (aid: number, d: NewStrongfirstEtk) => req<StrongfirstEtk>(`/api/athletes/${aid}/strongfirst-etk`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstEtk) => req<StrongfirstEtk>(`/api/athletes/${aid}/strongfirst-etk/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-etk/${id}`, { method: 'DELETE' }),
  },
  strongfirstPm: {
    list:   (aid: number) => req<StrongfirstPm[]>(`/api/athletes/${aid}/strongfirst-pm`),
    create: (aid: number, d: NewStrongfirstPm) => req<StrongfirstPm>(`/api/athletes/${aid}/strongfirst-pm`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstPm) => req<StrongfirstPm>(`/api/athletes/${aid}/strongfirst-pm/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-pm/${id}`, { method: 'DELETE' }),
  },
}

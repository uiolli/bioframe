import type {
  AppStatus, Center, DataInfo, Role, SessionUser, UserAccount,
  Athlete, NewAthlete, AthleteChanges, MeasurementSession, NewMeasurementSession,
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

/** Emesso quando il server non riconosce più la sessione. */
export const SESSION_EXPIRED = 'bioframe:session-expired'

const NO_ANSWER = 'BioFrame non risponde. Riprova tra un minuto; se continua, controlla che il computer del centro sia acceso o riavvialo.'

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts })
    .catch(() => { throw new Error(NO_ANSWER) })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({ error: NO_ANSWER }))
  // Nella pagina di accesso un 401 vuol dire password o codice errati, non sessione scaduta
  if (res.status === 401 && !['/api/login', '/api/recover'].includes(path)) window.dispatchEvent(new Event(SESSION_EXPIRED))
  if (!res.ok) throw new Error(data.error ? describeApiError(data.error) : `HTTP ${res.status}`)
  return data
}

const body = (method: string, d: unknown): RequestInit => ({ method, body: JSON.stringify(d) })

export const api = {
  session: {
    status: () => req<AppStatus>('/api/status'),
    setup: (d: { center: Center; admin: { username: string; password: string } }) => req<{ recovery_code: string }>('/api/setup', body('POST', d)),
    login: (d: { username: string; password: string }) => req<SessionUser>('/api/login', body('POST', d)),
    logout: () => req<void>('/api/logout', { method: 'POST' }),
    recover: (d: { code: string; username: string; password: string }) => req<{ recovery_code: string }>('/api/recover', body('POST', d)),
    changePassword: (d: { current: string; password: string }) => req<void>('/api/me/password', body('POST', d)),
    newRecoveryCode: (password: string) => req<{ recovery_code: string }>('/api/recovery-code', body('POST', { password })),
  },
  center: {
    get: () => req<Center>('/api/center'),
    update: (d: Center) => req<Center>('/api/center', body('PUT', d)),
  },
  data: {
    info: () => req<DataInfo>('/api/data'),
    loadDemo: () => req<{ demo: number }>('/api/data/demo', { method: 'POST' }),
    removeDemo: () => req<void>('/api/data/demo', { method: 'DELETE' }),
    restore: (file: File) => req<void>('/api/data/restore', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file }),
  },
  users: {
    list: () => req<UserAccount[]>('/api/users'),
    create: (d: { username: string; password: string; role: Role }) => req<UserAccount>('/api/users', body('POST', d)),
    update: (id: number, d: { username?: string; password?: string; role?: Role }) => req<UserAccount>(`/api/users/${id}`, body('PUT', d)),
    delete: (id: number) => req<void>(`/api/users/${id}`, { method: 'DELETE' }),
  },
  athletes: {
    list: () => req<Athlete[]>('/api/athletes'),
    get: (id: number) => req<Athlete>(`/api/athletes/${id}`),
    create: (d: NewAthlete) => req<Athlete>('/api/athletes', { method: 'POST', body: JSON.stringify(d) }),
    update: (id: number, d: AthleteChanges) => req<Athlete>(`/api/athletes/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (id: number) => req<void>(`/api/athletes/${id}`, { method: 'DELETE' }),
  },
  measurementSession: {
    create: (aid: number, d: NewMeasurementSession) => req<MeasurementSession>(`/api/athletes/${aid}/session`, body('POST', d)),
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

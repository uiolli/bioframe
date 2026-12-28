import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import AthleteNew from './pages/AthleteNew'
import AthleteProfile from './pages/AthleteProfile'
import SummaryPage from './pages/SummaryPage'
import AreaTiles from './components/AreaTiles'
import { OLD_PATHS } from './lib/nav'
import SomatotypePage from './pages/sections/SomatotypePage'
import CompositionPage, { BonesPage } from './pages/sections/CompositionPage'
import ShapePage from './pages/sections/ShapePage'
import StrengthPage from './pages/sections/StrengthPage'
import EndurancePage from './pages/sections/EndurancePage'
import FlexibilityPage from './pages/sections/FlexibilityPage'
import SpeedPage from './pages/sections/SpeedPage'
import AnthropometryPage from './pages/sections/AnthropometryPage'
import WellnessPage from './pages/sections/WellnessPage'
import RunningPage from './pages/sections/RunningPage'
import StrongFirstPage from './pages/sections/StrongFirstPage'
import SettingsPage from './pages/SettingsPage'

// Il generatore di PDF è pesante: si carica solo quando serve
const ReportPage = lazy(() => import('./pages/ReportPage'))

function Moved({ to }: { to: string }) {
  const { id } = useParams()
  return <Navigate to={`/athletes/${id}/${to}`} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/athletes/new" element={<AthleteNew />} />
      <Route path="/athletes/:id" element={<AthleteProfile />}>
        <Route index element={<SummaryPage />} />
        <Route path="body">
          <Route index element={<Navigate to="composition" replace />} />
          <Route path="composition" element={<CompositionPage />} />
          <Route path="bones" element={<BonesPage />} />
          <Route path="somatotype" element={<SomatotypePage />} />
          <Route path="circumferences" element={<AnthropometryPage />} />
          <Route path="shape" element={<ShapePage />} />
        </Route>
        <Route path="performance">
          <Route index element={<Navigate to="all" replace />} />
          <Route path="all" element={<AreaTiles area="performance" whenEmpty="Nessun test, per ora. Scegli una sezione qui sopra per inserirne uno." />} />
          <Route path="strength" element={<StrengthPage />} />
          <Route path="speed" element={<SpeedPage />} />
          <Route path="endurance" element={<EndurancePage />} />
          <Route path="running" element={<RunningPage />} />
          <Route path="flexibility" element={<FlexibilityPage />} />
          <Route path="strongfirst" element={<StrongFirstPage />} />
        </Route>
        <Route path="wellness" element={<WellnessPage />} />
        {Object.keys(OLD_PATHS).map(old => <Route key={old} path={old} element={<Moved to={OLD_PATHS[old]} />} />)}
        <Route path="report" element={<Suspense fallback={<div className="empty">Caricamento…</div>}><ReportPage /></Suspense>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

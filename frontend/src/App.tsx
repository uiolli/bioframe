import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import AthleteNew from './pages/AthleteNew'
import AthleteProfile from './pages/AthleteProfile'
import SomatotypePage from './pages/sections/SomatotypePage'
import BodyCompositionPage from './pages/sections/BodyCompositionPage'
import StrengthPage from './pages/sections/StrengthPage'
import EndurancePage from './pages/sections/EndurancePage'
import FlexibilityPage from './pages/sections/FlexibilityPage'
import SpeedPage from './pages/sections/SpeedPage'
import AnthropometryPage from './pages/sections/AnthropometryPage'
import WellnessPage from './pages/sections/WellnessPage'
import RunningPage from './pages/sections/RunningPage'
import StrongFirstPage from './pages/sections/StrongFirstPage'
import SettingsPage from './pages/SettingsPage'
import ReportPage from './pages/ReportPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/athletes/new" element={<AthleteNew />} />
      <Route path="/athletes/:id" element={<AthleteProfile />}>
        <Route index element={<Navigate to="somatotype" replace />} />
        <Route path="somatotype" element={<SomatotypePage />} />
        <Route path="body-composition" element={<BodyCompositionPage />} />
        <Route path="strength" element={<StrengthPage />} />
        <Route path="endurance" element={<EndurancePage />} />
        <Route path="flexibility" element={<FlexibilityPage />} />
        <Route path="speed" element={<SpeedPage />} />
        <Route path="anthropometry" element={<AnthropometryPage />} />
        <Route path="wellness" element={<WellnessPage />} />
        <Route path="running" element={<RunningPage />} />
        <Route path="strongfirst" element={<StrongFirstPage />} />
        <Route path="report" element={<ReportPage />} />
      </Route>
    </Routes>
  )
}

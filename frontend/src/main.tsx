import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { startUiScaling } from './uiScale'
import { applyLiteMode } from './game/performanceMode'
import { startPlayerSync } from './game/deckbattle/defaultPlayerSync'
import { AchievementToastHost } from './components/Achievements/AchievementToast'
import { installUprightTextEntry } from './components/MobileLandscapeGuard/UprightTextEntry'

startUiScaling()
installUprightTextEntry()
applyLiteMode()
startPlayerSync()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <AchievementToastHost />
  </React.StrictMode>,
)

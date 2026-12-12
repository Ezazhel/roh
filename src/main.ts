import { createApp } from 'vue'
import { createPinia } from 'pinia'

import router from './router'
import App from './App.vue'

import { catchUp, registerSystem, startGameLoop } from './core/gameLoop'
import { loadGame, loadSettings, startAutosave } from './core/save'
import { farmSystem } from './systems/farm'
import { minerSystem } from './systems/miner'
import { startUnlocks } from './systems/unlocks'
import { startOrders } from './systems/orders'
import { startNotifications } from './systems/notifications'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Systems are registered once, here, so they run whatever screen is shown.
// Order: production, then consumption. Unlocks are event-driven (startUnlocks).
registerSystem(farmSystem)
registerSystem(minerSystem)

loadSettings(pinia)
const offlineSeconds = loadGame(pinia)
catchUp(offlineSeconds)
startUnlocks()
startOrders()
startNotifications()

app.mount('#app')

startGameLoop()
startAutosave(pinia)

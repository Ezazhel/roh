import { createApp } from 'vue'
import { createPinia } from 'pinia'

import router from './router'
import App from './App.vue'

import { catchUp, registerSystem, startGameLoop } from './core/gameLoop'
import { loadGame, startAutosave } from './core/save'
import { farmFieldSystem } from './systems/FarmField'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Systems are registered once, here, so they run whatever screen is shown.
registerSystem(farmFieldSystem)

const offlineSeconds = loadGame(pinia)
catchUp(offlineSeconds)

app.mount('#app')

startGameLoop()
startAutosave(pinia)

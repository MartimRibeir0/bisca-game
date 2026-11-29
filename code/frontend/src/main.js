import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { io } from 'socket.io-client'
import App from './App.vue'
import router from './router'

// 1. Carregar variáveis do .env
const apiDomain = import.meta.env.VITE_API_DOMAIN
const wsConnection = import.meta.env.VITE_WS_CONNECTION

// 2. Logs para ajudar a ver se carregou bem no Cluster (Abre a consola do browser para ver)
console.log('[main.js] api domain:', apiDomain)
console.log('[main.js] ws connection:', wsConnection)

const app = createApp(App)

// 3. Configurar Socket e URLs
// NOTA: Como o código abaixo adiciona "http://", as variáveis no .env NÃO podem ter "http://"
app.provide('socket', io(wsConnection))
app.provide('serverBaseURL', `http://${apiDomain}`)
app.provide('apiBaseURL', `http://${apiDomain}/api`)

app.use(createPinia())
app.use(router)

app.mount('#app')




import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import '@/assets/styles/tailwind.css'

// A page opened before an update asks for files that no longer exist
window.addEventListener('vite:preloadError', () => window.location.reload())

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

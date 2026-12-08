import { createApp } from 'vue';
import App from './App.vue';
import { createRouter, createWebHistory } from 'vue-router';
import Routes from './routes';
import axios from 'axios';
import { applyTheme, savedTheme } from './themes';

applyTheme(savedTheme());
const app = createApp(App);

const router = createRouter({
  history: createWebHistory(),
  routes: Routes,
});

axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
axios.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config?.url?.endsWith('/api/users/login')) {
    localStorage.removeItem('emittedUser._id');
    localStorage.removeItem('emittedObject._id');
    router.push({ path: '/' });
  }
  return Promise.reject(error);
});

app.use(router);
router.isReady().then(() => app.mount('#app'));

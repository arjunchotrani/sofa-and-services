import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { MotionProvider } from './components/motion.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { PrivacyPage } from './pages/PrivacyPage.tsx';

const path = window.location.pathname.replace(/\/+$/, '') || '/';

function Root() {
  if (path === '/admin') return <AdminPage />;
  if (path === '/privacy') return <PrivacyPage />;
  return <App />;
}

if (path === '/admin') {
  document.title = 'Bookings Admin — Amardeep Cleaning & Service';
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex, nofollow';
  document.head.appendChild(robots);
} else if (path === '/privacy') {
  document.title = 'Privacy Notice — Amardeep Cleaning & Service';
}

createRoot(document.getElementById('root')!).render(
  <MotionProvider>
    <Root />
  </MotionProvider>
);

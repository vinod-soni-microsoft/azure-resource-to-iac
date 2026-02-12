import React from 'react';
import ReactDOM from 'react-dom/client';
import { ChakraProvider } from '@chakra-ui/react';
import { MsalProvider } from '@azure/msal-react';
import { Home } from './pages/Home';

const root = document.getElementById('root')!;

function showError(error: any) {
  const errorMsg = error?.message || String(error);
  root.innerHTML = '<div style="padding:40px;font-family:system-ui;max-width:600px;margin:50px auto;background:white;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,0.1);"><h1 style="color:#e53e3e;">⚠️ Error</h1><p style="color:#4a5568;">' + errorMsg + '</p></div>';
}

window.addEventListener('error', (e) => showError(e.error));
window.addEventListener('unhandledrejection', (e) => showError(e.reason));

console.log('App starting...');
root.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;"><div style="font-size:48px;">🔄</div></div>';

(async () => {
  try {
    const { msalInstance } = await import('./lib/authConfig');
    await msalInstance.initialize();
    ReactDOM.createRoot(root).render(<React.StrictMode><MsalProvider instance={msalInstance}><ChakraProvider><Home /></ChakraProvider></MsalProvider></React.StrictMode>);
    console.log('✅ App loaded');
  } catch (error) {
    console.error('Error:', error);
    showError(error);
  }
})();
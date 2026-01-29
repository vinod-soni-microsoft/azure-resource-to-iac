import React from 'react';
import ReactDOM from 'react-dom/client';
import { ChakraProvider } from '@chakra-ui/react';
import { MsalProvider } from '@azure/msal-react';
import { msalInstance } from './lib/authConfig';
import { Home } from './pages/Home';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MsalProvider instance={msalInstance}>
      <ChakraProvider>
        <Home />
      </ChakraProvider>
    </MsalProvider>
  </React.StrictMode>
);

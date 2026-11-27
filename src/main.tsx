import React from 'react';
import ReactDOM from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import outputs from '../amplify_outputs.json';
import App from './App';

Amplify.configure(outputs);

// Register the custom REST API (created in amplify/backend.ts) with the Amplify client
const existing = Amplify.getConfig();
const restApis = (outputs as { custom?: { API?: Record<string, unknown> } }).custom?.API ?? {};
Amplify.configure({
  ...existing,
  API: { ...existing.API, REST: restApis as never },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

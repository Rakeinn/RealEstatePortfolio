import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../wwwroot/css/site.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

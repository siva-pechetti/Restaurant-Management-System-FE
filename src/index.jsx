// index.jsx
// Entry point of the React app. It finds the <div id="root"> in index.html
// and shows the App component inside it.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

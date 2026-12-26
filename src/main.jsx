// main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import SmoothScroll from './components/SmoothScroll';
import { ThemeProvider } from './context/ThemeContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* 1. ThemeProvider wraps everything since it doesn't depend on routing or auth */}
    <ThemeProvider>
      {/* 2. BrowserRouter MUST stay outside AuthProvider */}
      <BrowserRouter>
        <SmoothScroll />
        {/* 3. AuthProvider stays inside so it can use useNavigate() */}
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
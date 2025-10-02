import React from 'react';
import ReactDOM from 'react-dom/client';
import Sidepanel from './Sidepanel.jsx';
import './Sidepanel.css';

const root = ReactDOM.createRoot(document.getElementById('sidepanel-root'));
root.render(
  <React.StrictMode>
    <Sidepanel />
  </React.StrictMode>
);

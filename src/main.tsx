import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initPwaUpdater} from './utils/pwaUpdate.ts';

initPwaUpdater();

createRoot(document.getElementById('root')!).render(<App />);

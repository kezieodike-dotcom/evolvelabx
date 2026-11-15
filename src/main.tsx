import '@fontsource-variable/manrope';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './brand.css';
import './home-interactions.css';
import './mobile.css';

createRoot(document.getElementById('root')!).render(<App />);

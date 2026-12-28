import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ExplorePage from './pages/Explore';
import EditorialPage from './pages/Editorial';

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<ExplorePage />} />
    <Route path="/editorial" element={<EditorialPage />} />
    <Route path="*" element={<div style={{ padding: 32, color: '#dfe5ef', background: '#0b0e14', minHeight: '100vh' }}>
      <h1>History Atlas</h1><p>Página não encontrada.</p><a href="/" style={{ color: '#91b4ff' }}>Voltar ao atlas</a>
    </div>} />
  </Routes></BrowserRouter>;
}

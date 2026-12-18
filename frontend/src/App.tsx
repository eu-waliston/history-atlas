import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ExplorePage from './pages/Explore';
import EditorialPage from './pages/Editorial';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ExplorePage />} />
        <Route path="/editorial" element={<EditorialPage />} />
      </Routes>
    </BrowserRouter>
  );
}
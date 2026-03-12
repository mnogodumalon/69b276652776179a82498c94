import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import ProduktePage from '@/pages/ProduktePage';
import ZutatenPage from '@/pages/ZutatenPage';
import AllergenePage from '@/pages/AllergenePage';
import NaehrwertangabenPage from '@/pages/NaehrwertangabenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="produkte" element={<ProduktePage />} />
          <Route path="zutaten" element={<ZutatenPage />} />
          <Route path="allergene" element={<AllergenePage />} />
          <Route path="naehrwertangaben" element={<NaehrwertangabenPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProjectListPage from '@/components/pages/ProjectListPage';
import GanttPage from '@/components/pages/GanttPage';
import StepDetailPage from '@/components/pages/StepDetailPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProjectListPage />} />
        <Route path="/project" element={<GanttPage />} />
        <Route path="/project/step/:stepId" element={<StepDetailPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

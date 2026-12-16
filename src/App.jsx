import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import { Layout } from './components/layout/Layout.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Clients from './pages/Clients.jsx';
import ClientDetail from './pages/ClientDetail.jsx';
import LeadPipeline from './pages/LeadPipeline.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import TaskList from './pages/TaskList.jsx';
import Estimates from './pages/Estimates.jsx';
import EstimateDetail from './pages/EstimateDetail.jsx';
import Invoices from './pages/Invoices.jsx';
import Schedule from './pages/Schedule.jsx';
import Designs from './pages/Designs.jsx';
import PhotosFiles from './pages/PhotosFiles.jsx';
import SiteManagement from './pages/SiteManagement.jsx';
import Finance from './pages/Finance.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/clients/:id" element={<ClientDetail />} />
            <Route path="/leads" element={<LeadPipeline />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/tasks" element={<TaskList />} />
            <Route path="/estimates" element={<Estimates />} />
            <Route path="/estimates/:id" element={<EstimateDetail />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/designs" element={<Designs />} />
            <Route path="/files" element={<PhotosFiles />} />
            <Route path="/site-management" element={<SiteManagement />} />
            <Route path="/finance" element={<Finance />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}

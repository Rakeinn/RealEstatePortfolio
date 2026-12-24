import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import AboutPage from './pages/AboutPage';
import LivingPage from './pages/LivingPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/Projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/Home/About" element={<AboutPage />} />
            <Route path="/recent-living" element={<LivingPage />} />
            <Route path="/Home/Living" element={<LivingPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/Home/Contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/Account/Login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/Admin/*" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}

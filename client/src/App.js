
import React from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import CustomerListPage from './pages/CustomerListPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import CustomerFormPage from './pages/CustomerFormPage';

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <h1>Customer Management</h1>
        <nav>
          <Link to="/customers">Customers</Link>
          <Link to="/customers/new" className="btn">New Customer</Link>
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/customers" />} />
          <Route path="/customers" element={<CustomerListPage />} />
          <Route path="/customers/new" element={<CustomerFormPage mode="create" />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/customers/:id/edit" element={<CustomerFormPage mode="edit" />} />
        </Routes>
      </main>
    </div>
  );
}

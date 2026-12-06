import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { Directory } from './pages/Directory';
import { Drafts } from './pages/Drafts';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { MyCVs } from './pages/MyCVs';
import { NotFound } from './pages/NotFound';
import { Profile } from './pages/Profile';
import { Sent } from './pages/Sent';
import { Settings } from './pages/Settings';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/cvs" element={<MyCVs />} />
            <Route path="/directory" element={<Directory />} />
            <Route path="/drafts" element={<Drafts />} />
            <Route path="/sent" element={<Sent />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

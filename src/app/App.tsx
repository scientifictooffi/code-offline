import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Backdrop } from '@/ui';
import { DataRoute } from './DataPage';
import { DevPage, MainPage } from './ParticipantPage';

function DevRoute() {
  const { group, formOrder } = useParams();
  const ok = (group === '1' || group === '2') && (formOrder === 'AB' || formOrder === 'BA');
  return ok ? <DevPage group={group} formOrder={formOrder} /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <>
      <Backdrop />
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/dev/:group/:formOrder" element={<DevRoute />} />
        <Route path="/data" element={<DataRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

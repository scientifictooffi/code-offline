import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { DataPage } from './DataPage';
import { FilmSession } from './FilmSession';
import { getOrAssignVariant, variantFromCode, variantPath } from './variant';

function Entry() {
  return <Navigate to={variantPath(getOrAssignVariant())} replace />;
}

function CodeRoute() {
  const { code } = useParams();
  const variant = variantFromCode(code);
  if (!variant) return <Navigate to="/" replace />;
  return <FilmSession key={variant} variant={variant} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Entry />} />
      <Route path="/s/:code" element={<CodeRoute />} />
      <Route path="/data" element={<DataPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

import { useEffect, useState } from 'react';
import type { DataClient, DataStatus } from '@/data/client';

/** Подписка на состояние отправки данных. */
export function useDataStatus(data: DataClient): DataStatus {
  const [status, setStatus] = useState(() => data.getStatus());
  useEffect(() => {
    const update = () => setStatus(data.getStatus());
    update();
    return data.subscribe(update);
  }, [data]);
  return status;
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
import type { JobState } from './model';

export const useHealth = () => useQuery({ queryKey: ['backend', 'health'], queryFn: api.fetchHealth, refetchInterval: 30_000, retry: false });
export const useAois = () => useQuery({ queryKey: ['backend', 'aois'], queryFn: api.fetchAois });
export const useTimeseries = (aoiId: string | null) => useQuery({ queryKey: ['backend', 'ndvi', aoiId], queryFn: () => api.fetchTimeseries(aoiId!), enabled: !!aoiId });
export const useMonitors = () => useQuery({ queryKey: ['backend', 'monitors'], queryFn: api.fetchMonitors });
export const useAlerts = (isRead?: boolean) => useQuery({ queryKey: ['backend', 'alerts', isRead ?? 'all'], queryFn: () => api.fetchAlerts(isRead) });

export const useCreateAoi = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.createAoi, onSuccess: () => qc.invalidateQueries({ queryKey: ['backend', 'aois'] }) });
};
export const useCreateMonitor = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.createMonitor, onSuccess: () => qc.invalidateQueries({ queryKey: ['backend', 'monitors'] }) });
};
export const useMarkAlertRead = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.markAlertRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['backend', 'alerts'] }) });
};

export const useStartAnalysis = () => useMutation({ mutationFn: api.startAnalysis });

/** Реальный анализ идёт 10–25 минут: опрашиваем статус задачи, пока она не завершится. */
export const useJob = (jobId: string | null, intervalMs = 5000) =>
  useQuery({
    queryKey: ['backend', 'job', jobId],
    queryFn: () => api.fetchJob(jobId!),
    enabled: !!jobId,
    refetchInterval: (q) => { const s = q.state.data?.status as JobState | undefined; return s === 'done' || s === 'failed' ? false : intervalMs; },
  });
export const useAnalysisResult = (jobId: string | null, ready: boolean) =>
  useQuery({ queryKey: ['backend', 'result', jobId], queryFn: () => api.fetchAnalysisResult(jobId!), enabled: !!jobId && ready, staleTime: Infinity });

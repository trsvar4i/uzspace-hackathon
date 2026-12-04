import { useQuery } from '@tanstack/react-query';
import { fetchAnalysis } from './api';

/** pair === null — анализ ещё не запускали, запрос не выполняется. */
export const useAnalysis = (pair: { from: string; to: string } | null) =>
  useQuery({
    queryKey: ['analysis', pair?.from, pair?.to],
    queryFn: () => fetchAnalysis(pair!.from, pair!.to),
    enabled: !!pair,
    staleTime: 5 * 60_000,
    retry: (count, err) => count < 1 && (err as { code?: string }).code !== 'PAIR_UNAVAILABLE',
  });

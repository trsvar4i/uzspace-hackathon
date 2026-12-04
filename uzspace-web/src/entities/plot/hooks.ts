import { useQuery } from '@tanstack/react-query';
import { fetchPlots } from './api';

export const usePlots = () => useQuery({ queryKey: ['plots'], queryFn: fetchPlots, staleTime: Infinity });

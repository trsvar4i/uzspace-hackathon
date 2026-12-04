import { useQuery } from '@tanstack/react-query';
import { fetchDates, fetchTerritory } from './api';

export const useTerritory = () => useQuery({ queryKey: ['territory'], queryFn: fetchTerritory, staleTime: Infinity });
export const useDates = () => useQuery({ queryKey: ['dates'], queryFn: fetchDates, staleTime: Infinity });

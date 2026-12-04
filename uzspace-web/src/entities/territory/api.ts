import { getJson } from '@/shared/api/http';
import { DatesDto, TerritoryDto } from './dto';
import { toAvailableDates, toTerritory } from './adapter';

export const fetchTerritory = async () => toTerritory(await getJson('/territory', TerritoryDto));
export const fetchDates = async () => toAvailableDates(await getJson('/dates', DatesDto));

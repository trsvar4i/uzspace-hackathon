import { getJson } from '@/shared/api/http';
import { AnalysisDto } from './dto';
import { toAnalysis } from './adapter';

export const fetchAnalysis = async (from: string, to: string) => toAnalysis(await getJson('/analyses', AnalysisDto, { from, to }));

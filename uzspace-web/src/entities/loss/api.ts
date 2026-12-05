import { z } from 'zod';
import { backend } from '@/shared/api/backend';
import { AlertDto, AnalysisResultDto, AoiDto, HealthDto, IdDto, JobIdDto, JobStatusDto, MonitorDto, NdviPointDto } from './dto';
import { toAlert, toAoi, toLossAnalysis, toMonitor } from './adapter';
import type { StartedAnalysis } from './model';

export const fetchHealth = async () => {
  // 503 тоже содержит тело Health: «часть сервисов недоступна» — это данные, а не сбой запроса.
  const r = await backend('GET', '/health', { 200: HealthDto, 503: HealthDto });
  return { ok: r.status === 200, postgres: r.data.postgres ?? 'down', redis: r.data.redis ?? 'down' };
};

export const fetchAois = async () => (await backend('GET', '/aois', { 200: z.array(AoiDto) })).data.map(toAoi);
export const createAoi = async (input: { name: string; geometry: GeoJSON.Polygon }) => (await backend('POST', '/aois', { 201: IdDto }, { body: input })).data.id;
export const fetchTimeseries = async (aoiId: string) => (await backend('GET', `/aois/${aoiId}/timeseries`, { 200: z.array(NdviPointDto) })).data;

export interface StartAnalysisInput { aoiId: string; periodBefore: string; periodAfter: string; source?: 'copernicus' | 'local' }
export async function startAnalysis(i: StartAnalysisInput): Promise<StartedAnalysis> {
  const r = await backend('POST', '/analyses', { 200: AnalysisResultDto, 202: JobIdDto } as never, {
    body: { aoi_id: i.aoiId, period_before: i.periodBefore, period_after: i.periodAfter, ...(i.source ? { source: i.source } : {}) },
  });
  return r.status === 200
    ? { kind: 'done', result: toLossAnalysis(AnalysisResultDto.parse(r.data)) }
    : { kind: 'queued', jobId: JobIdDto.parse(r.data).job_id };
}
export const fetchJob = async (id: string) => (await backend('GET', `/analyses/${id}`, { 200: JobStatusDto })).data;
export const fetchAnalysisResult = async (id: string) => toLossAnalysis((await backend('GET', `/analyses/${id}/result`, { 200: AnalysisResultDto })).data);

export const fetchMonitors = async () => (await backend('GET', '/monitors', { 200: z.array(MonitorDto) })).data.map(toMonitor);
export const createMonitor = async (i: { aoiId: string; intervalDays: number; thresholdHa: number }) =>
  (await backend('POST', '/monitors', { 201: IdDto }, { body: { aoi_id: i.aoiId, interval_days: i.intervalDays, alert_threshold_ha: i.thresholdHa } })).data.id;

export const fetchAlerts = async (isRead?: boolean) => (await backend('GET', '/alerts', { 200: z.array(AlertDto) }, { query: { is_read: isRead } })).data.map(toAlert);
export const markAlertRead = async (id: number) => { await backend('PATCH', `/alerts/${id}`, { 204: null }); };

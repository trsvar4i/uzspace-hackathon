import { z } from 'zod';

/** Схемы по openapi.yaml. Полигоны: GeoJSON EPSG:4326 (lon, lat). */
export const PolygonDto = z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(z.array(z.number()).min(2))) });
export const PeriodDto = z.string().regex(/^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/);
export const JobState = z.enum(['queued', 'running', 'done', 'failed']);

export const HealthDto = z.object({ postgres: z.enum(['ok', 'down']).optional(), redis: z.enum(['ok', 'down']).optional() });
export const IdDto = z.object({ id: z.string() });
export const JobIdDto = z.object({ job_id: z.string() });
export const AoiDto = z.object({ id: z.string(), name: z.string(), geometry: PolygonDto, created_at: z.string() });
export const NdviPointDto = z.object({ date: z.string(), ndvi: z.number() });
export const JobStatusDto = z.object({ status: JobState, error: z.string().optional(), created_at: z.string(), finished_at: z.string().optional() });

const LossFeatureDto = z.object({
  type: z.literal('Feature'),
  geometry: z.record(z.string(), z.unknown()),
  properties: z.object({
    area_ha: z.number(),
    cause: z.enum(['fire', 'logging']).nullable().optional(),
    became: z.string().nullable().optional(),
    confidence: z.number().nullable().optional(),
  }),
});
export const AnalysisResultDto = z.object({
  job_id: z.string(),
  aoi_id: z.string(),
  period_before: PeriodDto,
  period_after: PeriodDto,
  stats: z.object({ forest_area_ha: z.number(), loss_area_ha: z.number(), loss_percent: z.number() }),
  polygons: z.object({ type: z.literal('FeatureCollection'), features: z.array(LossFeatureDto) }),
  layers: z.object({
    before_rgb: z.string(), after_rgb: z.string(), loss_mask: z.string(),
    bounds: z.tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])]),
  }),
  model: z.object({ version: z.string() }),
  warnings: z.array(z.string()).optional(),
});
export const MonitorDto = z.object({
  id: z.string(), aoi_id: z.string(), interval_days: z.number(), alert_threshold_ha: z.number(), active: z.boolean(),
  last_run_at: z.string().nullable().optional(),
  last_job: z.object({ job_id: z.string(), status: JobState, loss_area_ha: z.number().nullable().optional(), finished_at: z.string().nullable().optional() }).nullable().optional(),
});
export const AlertDto = z.object({ id: z.number(), monitor_id: z.string(), job_id: z.string(), loss_area_ha: z.number(), is_read: z.boolean(), created_at: z.string() });

export type AnalysisResultDtoT = z.infer<typeof AnalysisResultDto>;

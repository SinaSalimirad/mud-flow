import { queryOptions } from "@tanstack/react-query";
import { type DailyReportCreate, type DailyReportPayload, dailyReportListSchema, dailyReportSchema } from "validation";
import { getApi, readResponse } from "@/lib/api-client";

const root = (wellId: string) => ["daily-reports", wellId] as const;
const reports = (wellId: string) => getApi().api.v1.wells({ wellId })["daily-reports"];
export const dailyReportApi = {
  all: root,
  list: (wellId: string, page: number, status?: "draft" | "finalized") => queryOptions({
    queryKey: [...root(wellId), "list", page, status],
    queryFn: async () => readResponse(await reports(wellId).get({ query: { page, page_size: 20, status } }), dailyReportListSchema),
  }),
  detail: (wellId: string, reportId: string) => queryOptions({
    queryKey: [...root(wellId), "detail", reportId],
    queryFn: async () => readResponse(await reports(wellId)({ reportId }).get(), dailyReportSchema),
  }),
  create: async (wellId: string, input: DailyReportCreate) => readResponse(await reports(wellId).post(input), dailyReportSchema),
  update: async (wellId: string, reportId: string, version: number, payload: DailyReportPayload) =>
    readResponse(await reports(wellId)({ reportId }).patch({ expected_version: version, payload }), dailyReportSchema),
  finalize: async (wellId: string, reportId: string, version: number, reviewNote: string) =>
    readResponse(await reports(wellId)({ reportId }).finalize.post({ expected_version: version, acknowledged: true, review_note: reviewNote }), dailyReportSchema),
};

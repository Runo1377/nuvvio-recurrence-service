import Fastify from "fastify";
import cors from "@fastify/cors";
import { PreviewRequestSchema, OccurrencesListRequestSchema, CompleteRequestSchema, SeriesSchema } from "./types.js";
import { expandPreview, expandWindow } from "./rruleUtil.js";
async function start() {
    const app = Fastify({ logger: true });
    await app.register(cors, { origin: true });
    app.get("/", async () => ({ ok: true, service: "nuvvio-recurrence-service", version: "1.0.0" }));
    app.post("/series/normalize", async (req, reply) => {
        const parsed = SeriesSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: "Invalid series", issues: parsed.error.issues });
        }
        return { series: parsed.data };
    });
    app.post("/series/preview", async (req, reply) => {
        const parsed = PreviewRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: "Invalid preview request", issues: parsed.error.issues });
        }
        const { series, count } = parsed.data;
        const dates = expandPreview(series, count);
        return { dates };
    });
    app.post("/occurrences/list", async (req, reply) => {
        const parsed = OccurrencesListRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: "Invalid list request", issues: parsed.error.issues });
        }
        const { series, window } = parsed.data;
        const results = series.flatMap((s) => {
            const dates = expandWindow(s, window.from, window.to);
            return dates.map((date) => ({
                seriesId: s.id ?? null,
                title: s.title,
                subjectId: s.subjectId,
                studentId: s.studentId,
                date,
                startTime: s.startTime ?? null,
                endTime: s.endTime ?? null,
            }));
        });
        return { occurrences: results };
    });
    app.post("/occurrence/complete", async (req, reply) => {
        const parsed = CompleteRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: "Invalid complete request", issues: parsed.error.issues });
        }
        const { seriesId, series, occurrenceDate } = parsed.data;
        if (!seriesId && !series) {
            return reply.code(400).send({ error: "Provide seriesId or series" });
        }
        const base = series ?? undefined;
        const row = {
            seriesId: seriesId ?? null,
            title: base?.title ?? "Task",
            subjectId: base?.subjectId ?? null,
            studentId: base?.studentId ?? null,
            date: occurrenceDate,
            status: "done",
            completedAt: new Date().toISOString(),
        };
        return { task: row };
    });
    const port = process.env.PORT ? Number(process.env.PORT) : 3000;
    await app.listen({ port, host: "0.0.0.0" });
    app.log.info(`Listening on ${port}`);
}
start().catch((err) => {
    console.error(err);
    process.exit(1);
});

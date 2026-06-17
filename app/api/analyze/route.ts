import { AnalysisError, analyzeReport } from "@/src/features/ai/api/gemini";
import { analyzeRequestSchema } from "@/src/features/ai/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "A valid audit report is required" }, { status: 400 });
  }

  try {
    const analysis = await analyzeReport(parsed.data.report);
    return Response.json(analysis);
  } catch (error) {
    if (error instanceof AnalysisError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Analysis failed" }, { status: 500 });
  }
}

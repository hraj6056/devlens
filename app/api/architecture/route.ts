import { ArchitectureError, generatePlan } from "@/src/features/architecture/api/architect";
import { architectureRequestSchema } from "@/src/features/architecture/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = architectureRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Describe the feature in a few words" }, { status: 400 });
  }

  try {
    const plan = await generatePlan(parsed.data.description);
    return Response.json(plan);
  } catch (error) {
    if (error instanceof ArchitectureError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Generation failed" }, { status: 500 });
  }
}

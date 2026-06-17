import { SystemDesignError, generateDesign } from "@/src/features/system-design/api/design";
import { systemDesignRequestSchema } from "@/src/features/system-design/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = systemDesignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Describe the system in a few words" }, { status: 400 });
  }

  try {
    const design = await generateDesign(parsed.data.description);
    return Response.json(design);
  } catch (error) {
    if (error instanceof SystemDesignError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Generation failed" }, { status: 500 });
  }
}

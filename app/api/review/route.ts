import { ReviewError, reviewComponent } from "@/src/features/review/api/review";
import { reviewRequestSchema } from "@/src/features/review/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reviewRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Paste a component (at least a few lines)" }, { status: 400 });
  }

  try {
    const result = await reviewComponent(parsed.data.code);
    return Response.json(result);
  } catch (error) {
    if (error instanceof ReviewError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Review failed" }, { status: 500 });
  }
}

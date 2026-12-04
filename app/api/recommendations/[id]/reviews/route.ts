import { createReview, validateReview } from "@/lib/reviews";

type ReviewBody = {
  rating?: unknown;
  comment?: unknown;
  reviewerName?: unknown;
};

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  console.log("[api] POST /api/recommendations/[id]/reviews", id);

  let body: ReviewBody;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      console.log("[api] POST /api/recommendations/[id]/reviews -> 400", id);
      return Response.json({ ok: false, error: "Invalid request body." }, { status: 400 });
    }
    body = parsed as ReviewBody;
  } catch {
    console.log("[api] POST /api/recommendations/[id]/reviews -> 400", id);
    return Response.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const result = validateReview(body);
  if (!result.ok) {
    console.log("[api] POST /api/recommendations/[id]/reviews -> 400", id);
    return Response.json({ ok: false, errors: result.errors }, { status: 400 });
  }

  try {
    const review = await createReview(id, result.data);
    if (!review) {
      console.log("[api] POST /api/recommendations/[id]/reviews -> 404", id);
      return Response.json({ ok: false, error: "Recommendation not found." }, { status: 404 });
    }
    console.log("[api] POST /api/recommendations/[id]/reviews -> 201", id);
    return Response.json({ ok: true, review }, { status: 201 });
  } catch {
    console.log("[api] POST /api/recommendations/[id]/reviews -> 500", id);
    return Response.json({ ok: false, error: "Could not save the review." }, { status: 500 });
  }
}

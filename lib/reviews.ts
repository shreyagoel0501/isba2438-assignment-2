import { prisma } from "./prisma";

export type Review = {
  id: string;
  rating: number;
  comment: string;
  reviewerName: string;
  createdAt: string;
};

export function validateReview(input: {
  rating?: unknown;
  comment?: unknown;
  reviewerName?: unknown;
}):
  | { ok: true; data: { rating: number; comment: string; reviewerName: string } }
  | { ok: false; errors: { rating?: string; comment?: string; reviewerName?: string } } {
  const errors: { rating?: string; comment?: string; reviewerName?: string } = {};

  let rating: number | undefined;
  if (
    typeof input.rating !== "number" ||
    !Number.isInteger(input.rating) ||
    input.rating < 1 ||
    input.rating > 5
  ) {
    errors.rating = "Rating must be a whole number between 1 and 5.";
  } else {
    rating = input.rating;
  }

  const comment = typeof input.comment === "string" ? input.comment.trim() : "";
  if (!comment) errors.comment = "Please write a comment.";
  else if (comment.length > 500) errors.comment = "Comment must be at most 500 characters.";

  const reviewerName = typeof input.reviewerName === "string" ? input.reviewerName.trim() : "";
  if (!reviewerName) errors.reviewerName = "Please enter your name.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { rating: rating as number, comment, reviewerName } };
}

export async function createReview(
  recommendationId: string,
  data: { rating: number; comment: string; reviewerName: string }
): Promise<Review | null> {
  const recommendation = await prisma.recommendation.findUnique({
    where: { id: recommendationId },
    select: { id: true },
  });
  if (!recommendation) return null;

  const review = await prisma.review.create({
    data: {
      rating: data.rating,
      comment: data.comment,
      reviewerName: data.reviewerName,
      recommendationId,
    },
  });

  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    reviewerName: review.reviewerName,
    createdAt: review.createdAt.toISOString(),
  };
}

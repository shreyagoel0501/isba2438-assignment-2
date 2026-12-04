import type { Prisma } from "./generated/prisma/client";
import { prisma } from "./prisma";
import { findPosterUrl } from "./posters";
import type { Review } from "./reviews";

export type RecommendationKind = "movie" | "show" | "book";

export type Recommendation = {
  id: string;
  title: string;
  kind: RecommendationKind;
  why: string;
  recommendedBy: string;
  year?: number;
  posterUrl?: string;
  createdAt: string;
  updatedAt: string;
  reviews: Review[];
};

const recommendationInclude = {
  recommender: true,
  reviews: {
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.RecommendationInclude;

type RecommendationRow = Prisma.RecommendationGetPayload<{
  include: typeof recommendationInclude;
}>;

function toRecommendation(row: RecommendationRow): Recommendation {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    why: row.why,
    recommendedBy: row.recommender.name,
    year: row.year ?? undefined,
    posterUrl: row.posterUrl ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    reviews: row.reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      reviewerName: review.reviewerName,
      createdAt: review.createdAt.toISOString(),
    })),
  };
}

export async function readRecommendations(): Promise<Recommendation[]> {
  const rows = await prisma.recommendation.findMany({
    include: recommendationInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toRecommendation);
}

export async function getRecommendation(id: string): Promise<Recommendation | null> {
  const row = await prisma.recommendation.findUnique({
    where: { id },
    include: recommendationInclude,
  });
  return row ? toRecommendation(row) : null;
}

export function validateRecommendation(input: {
  title?: unknown;
  kind?: unknown;
  why?: unknown;
  recommendedBy?: unknown;
  year?: unknown;
}):
  | {
      ok: true;
      data: {
        title: string;
        kind: RecommendationKind;
        why: string;
        recommendedBy: string;
        year?: number;
      };
    }
  | { ok: false; errors: { title?: string; kind?: string; why?: string; recommendedBy?: string; year?: string } } {
  const errors: { title?: string; kind?: string; why?: string; recommendedBy?: string; year?: string } = {};

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) errors.title = "Please enter a title.";

  const kinds: RecommendationKind[] = ["movie", "show", "book"];
  const kind = typeof input.kind === "string" ? (input.kind.trim() as RecommendationKind) : ("" as RecommendationKind);
  if (!kinds.includes(kind)) errors.kind = "Please choose movie, show or book.";

  const why = typeof input.why === "string" ? input.why.trim() : "";
  if (!why) errors.why = "Please tell me why you recommend it.";

  const recommendedBy = typeof input.recommendedBy === "string" ? input.recommendedBy.trim() : "";
  if (!recommendedBy) errors.recommendedBy = "Please enter your name.";

  let year: number | undefined;
  if (input.year !== undefined && input.year !== null && input.year !== "") {
    if (
      typeof input.year !== "number" ||
      !Number.isInteger(input.year) ||
      input.year < 1900 ||
      input.year > 2100
    ) {
      errors.year = "Year must be a whole number between 1900 and 2100.";
    } else {
      year = input.year;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { title, kind, why, recommendedBy, year } };
}

export async function createRecommendation(data: {
  title: string;
  kind: RecommendationKind;
  why: string;
  recommendedBy: string;
  year?: number;
}): Promise<Recommendation> {
  const posterUrl = await findPosterUrl(data.title, data.kind, data.year);
  const row = await prisma.recommendation.create({
    data: {
      title: data.title,
      kind: data.kind,
      why: data.why,
      year: data.year ?? null,
      posterUrl: posterUrl ?? null,
      recommender: {
        connectOrCreate: {
          where: { name: data.recommendedBy },
          create: { name: data.recommendedBy },
        },
      },
    },
    include: recommendationInclude,
  });
  return toRecommendation(row);
}

export async function updateRecommendation(
  id: string,
  data: {
    title: string;
    kind: RecommendationKind;
    why: string;
    recommendedBy: string;
    year?: number;
  }
): Promise<Recommendation | null> {
  const existing = await prisma.recommendation.findUnique({
    where: { id },
    include: { recommender: true },
  });
  if (!existing) return null;

  const detailsChanged =
    existing.title !== data.title || existing.kind !== data.kind || existing.year !== data.year;

  const posterUrl =
    detailsChanged || !existing.posterUrl
      ? await findPosterUrl(data.title, data.kind, data.year)
      : existing.posterUrl;

  const row = await prisma.recommendation.update({
    where: { id },
    data: {
      title: data.title,
      kind: data.kind,
      why: data.why,
      year: data.year ?? null,
      posterUrl: posterUrl ?? null,
      recommender: {
        connectOrCreate: {
          where: { name: data.recommendedBy },
          create: { name: data.recommendedBy },
        },
      },
    },
    include: recommendationInclude,
  });
  return toRecommendation(row);
}

export async function deleteRecommendation(id: string): Promise<boolean> {
  const existing = await prisma.recommendation.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.recommendation.delete({ where: { id } });
  return true;
}

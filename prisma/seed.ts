import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Kind } from "../lib/generated/prisma/client";
import recommendations from "../data/recommendations.json";

type RecommendationSeed = {
  title: string;
  kind: string;
  year?: number;
  why: string;
  posterUrl?: string;
};

type ReviewSeed = {
  title: string;
  rating: number;
  comment: string;
  reviewerName: string;
};

const reviews: ReviewSeed[] = [
  {
    title: "Gone Girl",
    rating: 5,
    comment: "Still thinking about that twist.",
    reviewerName: "Ananya",
  },
  {
    title: "Gone Girl",
    rating: 4,
    comment: "Slow start but so worth it.",
    reviewerName: "Rohan",
  },
  {
    title: "The Housemaid",
    rating: 5,
    comment: "Read it in one weekend.",
    reviewerName: "Maya",
  },
  {
    title: "Stay Close",
    rating: 4,
    comment: "Great binge watch.",
    reviewerName: "Ananya",
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await prisma.review.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.recommender.deleteMany();

  const recommender = await prisma.recommender.create({
    data: { name: "Shreya" },
  });

  const idsByTitle = new Map<string, string>();
  for (const rec of recommendations as RecommendationSeed[]) {
    const created = await prisma.recommendation.create({
      data: {
        title: rec.title,
        kind: rec.kind as Kind,
        year: rec.year ?? null,
        why: rec.why,
        posterUrl: rec.posterUrl ?? null,
        recommenderId: recommender.id,
      },
    });
    idsByTitle.set(rec.title, created.id);
  }

  await prisma.review.createMany({
    data: reviews.map((review) => ({
      rating: review.rating,
      comment: review.comment,
      reviewerName: review.reviewerName,
      recommendationId: idsByTitle.get(review.title)!,
    })),
  });

  console.log(
    `Seeded ${idsByTitle.size} recommendations for ${recommender.name} and ${reviews.length} reviews.`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

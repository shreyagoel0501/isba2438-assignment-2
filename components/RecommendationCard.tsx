"use client";

import { useState } from "react";
import Image from "next/image";
import type { Recommendation } from "@/lib/recommendations";
import ReviewList from "@/components/ReviewList";
import ReviewForm from "@/components/ReviewForm";

type RecommendationCardProps = {
  recommendation: Recommendation;
  onEdit: (recommendation: Recommendation) => void;
  onDelete: (id: string) => void;
  onAddToWatchlist: (recommendation: Recommendation) => void;
  onReviewAdded: () => void;
};

const posterSizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

export default function RecommendationCard({
  recommendation,
  onEdit,
  onDelete,
  onAddToWatchlist,
  onReviewAdded,
}: RecommendationCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const showPoster = Boolean(recommendation.posterUrl) && !imageFailed;

  const reviews = recommendation.reviews;
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviewCount
      : null;

  return (
    <article className="flex flex-col rounded-sm border border-border bg-card p-8 transition-all duration-200 hover:border-blush">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-sm">
        {showPoster ? (
          <Image
            src={recommendation.posterUrl as string}
            alt={`${recommendation.title} poster`}
            fill
            sizes={posterSizes}
            className="object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-blush-pale">
            <span className="font-display text-6xl text-blush-deep">
              {recommendation.title.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl">{recommendation.title}</h2>
        <div className="flex items-center gap-2">
          {recommendation.year !== undefined && (
            <span className="font-mono text-xs text-muted">{recommendation.year}</span>
          )}
          <span className="rounded-full bg-blush-pale px-3 py-1 font-mono text-xs text-blush-deep">
            {recommendation.kind}
          </span>
        </div>
      </div>
      <p className="mt-2 text-muted">{recommendation.why}</p>
      <p className="mt-3 text-sm" aria-label={averageRating !== null ? `Average rating ${averageRating.toFixed(1)} out of 5` : "No reviews yet"}>
        {averageRating !== null ? (
          <>
            <span className="text-blush-deep">{averageRating.toFixed(1)} ★</span>
            <span className="text-muted">
              {" · "}{reviewCount} {reviewCount === 1 ? "review" : "reviews"}
            </span>
          </>
        ) : (
          <span className="text-muted">No reviews yet</span>
        )}
      </p>
      <p className="mt-4 font-mono text-xs uppercase tracking-[0.3em] text-blush-deep">
        Recommended by {recommendation.recommendedBy}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => onAddToWatchlist(recommendation)}
          className="text-xs uppercase tracking-widest text-blush-deep transition-colors hover:text-foreground"
        >
          Add to watchlist
        </button>
        <button
          type="button"
          onClick={() => onEdit(recommendation)}
          className="text-xs uppercase tracking-widest text-muted transition-colors hover:text-blush-deep"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(recommendation.id)}
          className="text-xs uppercase tracking-widest text-muted transition-colors hover:text-red-600"
        >
          Delete
        </button>
        <button
          type="button"
          onClick={() => setShowReviews((open) => !open)}
          aria-expanded={showReviews}
          className="text-xs uppercase tracking-widest text-blush-deep transition-colors hover:text-foreground"
        >
          {showReviews ? "Hide reviews" : "Show reviews"}
        </button>
      </div>
      {showReviews && (
        <div className="mt-6 border-t border-border pt-6">
          <ReviewList reviews={recommendation.reviews} />
          <ReviewForm recommendationId={recommendation.id} onSaved={onReviewAdded} />
        </div>
      )}
    </article>
  );
}

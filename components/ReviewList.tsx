import type { Review } from "@/lib/reviews";

type ReviewListProps = {
  reviews: Review[];
};

const starPositions = [1, 2, 3, 4, 5];

export default function ReviewList({ reviews }: ReviewListProps) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted">No reviews yet.</p>;
  }

  const sorted = [...reviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <ul className="space-y-4">
      {sorted.map((review) => (
        <li key={review.id} className="rounded-sm border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <span
              role="img"
              aria-label={`Rated ${review.rating} out of 5`}
              className="text-sm leading-none tracking-wide"
            >
              {starPositions.map((star) => (
                <span
                  key={star}
                  aria-hidden="true"
                  className={star <= review.rating ? "text-blush-deep" : "text-blush-light"}
                >
                  {star <= review.rating ? "★" : "☆"}
                </span>
              ))}
            </span>
            <span className="font-mono text-xs text-muted">
              {new Date(review.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <p className="mt-3 text-sm">{review.comment}</p>
          <p className="mt-2 font-mono text-xs uppercase tracking-widest text-muted">
            by {review.reviewerName}
          </p>
        </li>
      ))}
    </ul>
  );
}

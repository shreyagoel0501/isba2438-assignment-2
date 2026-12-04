"use client";

import { useState } from "react";

type ReviewFormProps = {
  recommendationId: string;
  onSaved: () => void;
};

type FieldErrors = { rating?: string; comment?: string; reviewerName?: string };

const starOptions = [1, 2, 3, 4, 5];

const emptyValues = { comment: "", reviewerName: "" };

export default function ReviewForm({ recommendationId, onSaved }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage(null);
    setErrors({});

    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: rating === 0 ? undefined : rating,
          comment: values.comment,
          reviewerName: values.reviewerName,
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        errors?: FieldErrors;
        error?: string;
      };

      if (response.status === 201 && data.ok) {
        setRating(0);
        setValues(emptyValues);
        setSavedMessage("Thanks for your review!");
        onSaved();
      } else if (data.errors) {
        setErrors(data.errors);
      } else {
        setErrorMessage(data.error ?? "Something went wrong. Please try again.");
      }
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
      <h3 className="font-display text-xl">Write a review</h3>

      {savedMessage && (
        <p
          role="status"
          className="rounded-xl border border-blush bg-blush-pale px-4 py-3 text-sm text-blush-deep"
        >
          {savedMessage}
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      <div>
        <span className="block font-mono text-xs uppercase tracking-widest text-muted">Rating</span>
        <div className="mt-2 flex items-center gap-1" role="group" aria-label="Rate out of 5">
          {starOptions.map((star) => {
            const filled = rating >= star;
            return (
              <button
                key={star}
                type="button"
                aria-label={`Rate ${star} out of 5`}
                aria-pressed={rating === star}
                disabled={pending}
                onClick={() => setRating(star)}
                className={`text-xl leading-none transition-colors disabled:opacity-50 ${
                  filled ? "text-blush-deep" : "text-blush-light hover:text-blush"
                }`}
              >
                ★
              </button>
            );
          })}
        </div>
        {errors.rating && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.rating}</p>}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`review-comment-${recommendationId}`} className="block font-mono text-xs uppercase tracking-widest text-muted">
            Comment
          </label>
          <span className="font-mono text-xs text-muted">{values.comment.length}/500</span>
        </div>
        <textarea
          id={`review-comment-${recommendationId}`}
          name="comment"
          rows={3}
          maxLength={500}
          value={values.comment}
          onChange={handleChange}
          className="mt-2 block w-full rounded-sm border border-border bg-card px-4 py-3 text-sm outline-none transition-colors focus:border-blush-deep focus:ring-2 focus:ring-blush/30"
        />
        {errors.comment && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.comment}</p>}
      </div>

      <div>
        <label htmlFor={`review-name-${recommendationId}`} className="block font-mono text-xs uppercase tracking-widest text-muted">
          Your name
        </label>
        <input
          id={`review-name-${recommendationId}`}
          name="reviewerName"
          type="text"
          value={values.reviewerName}
          onChange={handleChange}
          className="mt-2 block w-full rounded-sm border border-border bg-card px-4 py-3 text-sm outline-none transition-colors focus:border-blush-deep focus:ring-2 focus:ring-blush/30"
        />
        {errors.reviewerName && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.reviewerName}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-blush px-8 py-4 text-sm uppercase tracking-widest text-foreground transition-colors hover:bg-blush-deep hover:text-white disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save review"}
      </button>
    </form>
  );
}

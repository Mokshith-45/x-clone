"use client";

// Collects a text-only reply while preserving drafts when publishing fails.
import { LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";

/**
 * Renders a controlled, accessible composer for one flat post reply.
 */
export default function ReplyComposer({
  username,
  displayName,
  avatarUrl,
  isSubmitting,
  onSubmit,
  initialContent = "",
}: {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isSubmitting: boolean;
  onSubmit: (content: string) => Promise<void>;
  initialContent?: string;
}) {
  const [content, setContent] = useState(initialContent);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const characterCount = Array.from(content).length;
  const isValid =
    Boolean(content.trim()) && characterCount <= 280 && !isSubmitting;

  /**
   * Prevents duplicate submits and clears the draft only after server success.
   */
  async function submitReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || submittingRef.current) return;
    submittingRef.current = true;
    setError("");
    try {
      await onSubmit(content);
      setContent("");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to post your reply.",
      );
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <form
      id="reply-composer"
      className="flex gap-3 border-b border-line p-4"
      onSubmit={(event) => void submitReply(event)}
    >
      <DefaultAvatar src={avatarUrl} name={displayName} />
      <div className="min-w-0 flex-1">
        <p className="mb-2 text-sm text-muted">
          Replying to <span className="text-brand">@{username}</span>
        </p>
        <textarea
          id="reply-composer-input"
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setError("");
          }}
          disabled={isSubmitting}
          maxLength={560}
          rows={2}
          aria-label="Post your reply"
          aria-describedby="reply-character-count reply-error"
          placeholder="Post your reply"
          className="min-h-20 w-full resize-y bg-transparent py-2 outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-brand"
        />
        {(error || characterCount > 280) && (
          <p id="reply-error" role="alert" className="text-sm text-red-500">
            {error || "Replies must be 280 characters or fewer."}
          </p>
        )}
        <div className="mt-2 flex items-center justify-end gap-3 border-t border-line pt-3">
          <span
            id="reply-character-count"
            className={`text-sm ${
              characterCount > 280 ? "text-red-500" : "text-muted"
            }`}
          >
            {characterCount}/280
          </span>
          <button
            type="submit"
            disabled={!isValid}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-5 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting && (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            )}
            {isSubmitting ? "Replying…" : "Reply"}
          </button>
        </div>
      </div>
    </form>
  );
}

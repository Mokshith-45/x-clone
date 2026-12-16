"use client";

// Collects a text/image post draft and preserves it unless publishing succeeds.
import { ImageIcon, LoaderCircle, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";
import { useConfirmation } from "@/contexts/confirmation-context";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";

const supportedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Submits one optional image and text only after validation and server success.
 */
export default function PostComposer({
  onPost,
  isSubmitting = false,
  displayName = "Profile",
  avatarUrl = null,
  initialDraft,
}: {
  onPost: (content: string, image: File | null) => Promise<void> | void;
  isSubmitting?: boolean;
  displayName?: string;
  avatarUrl?: string | null;
  initialDraft?: { content?: string; image?: File | null };
}) {
  const [text, setText] = useState(initialDraft?.content ?? "");
  const [image, setImage] = useState<File | null>(initialDraft?.image ?? null);
  const [error, setError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const submittingRef = useRef(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { confirm } = useConfirmation();
  const characterCount = Array.from(text).length;
  const hasDraft = Boolean(text.length || image);
  const invalidText = characterCount > 280;
  const canSubmit =
    hasDraft && !invalidText && !selectionError && !isSubmitting;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 240)}px`;
  }, [text]);

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  /**
   * Validates file metadata for immediate feedback; the server decodes the image.
   */
  function chooseImage(file: File | undefined) {
    setError("");
    setSelectionError("");
    setImageFailed(false);
    if (!file) return;
    if (file.size < 1 || file.size > MAX_AVATAR_BYTES) {
      setSelectionError("Choose an image smaller than 3 MB.");
      return;
    }
    if (!supportedImageTypes.has(file.type)) {
      setSelectionError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    setImage(file);
  }

  /**
   * Removes a local preview without uploading or asking for destructive confirmation.
   */
  function removeImage() {
    setImage(null);
    setSelectionError("");
    setImageFailed(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  /**
   * Confirms discarding a non-empty draft and resets it only after confirmation.
   */
  async function discardDraft() {
    if (isSubmitting) return;
    const accepted = await confirm({
      title: "Discard post?",
      description: "Your unsaved post will be lost.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      variant: "destructive",
    });
    if (!accepted) return;
    setText("");
    setError("");
    removeImage();
  }

  /**
   * Keeps the draft on errors and clears its text and image only after success.
   */
  async function submitPost() {
    if (
      !canSubmit ||
      submittingRef.current ||
      (!text.trim() && !image)
    ) return;
    submittingRef.current = true;
    setError("");
    try {
      await onPost(text, image);
      setText("");
      removeImage();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to publish your post. Your draft is still available.",
      );
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <form
      className="flex gap-3 border-b border-line p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submitPost();
      }}
    >
      <DefaultAvatar src={avatarUrl} name={displayName} />
      <div className="min-w-0 flex-1">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError("");
          }}
          disabled={isSubmitting}
          rows={2}
          placeholder="What's happening?"
          aria-label="Post text"
          aria-describedby="post-character-count post-error"
          className="max-h-60 w-full resize-none overflow-y-auto bg-transparent py-2 text-xl outline-none placeholder:text-muted"
        />
        {image && (
          <div className="relative mt-2 overflow-hidden rounded-2xl border border-line">
            {imageFailed ? (
              <p role="alert" className="p-6 text-sm text-muted">
                The selected image preview could not be displayed.
              </p>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected post image preview"
                onError={() => setImageFailed(true)}
                className="max-h-[28rem] w-full object-contain"
              />
            ) : null}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={removeImage}
              aria-label="Remove selected image"
              className="absolute right-2 top-2 rounded-full bg-bg/90 p-2 text-text hover:bg-surface disabled:opacity-50"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>
        )}
        {(selectionError || error) && (
          <p id="post-error" role="alert" className="mt-2 text-sm text-red-500">
            {selectionError || error}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <label
            aria-label="Attach an image"
            className={`cursor-pointer rounded-full p-2 text-brand hover:bg-surface ${
              isSubmitting ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <ImageIcon aria-hidden="true" />
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isSubmitting}
              className="sr-only"
              aria-label="Choose a post image"
              onChange={(event) => {
                chooseImage(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          <span
            id="post-character-count"
            className={`ml-auto text-sm ${
              invalidText ? "text-red-500" : "text-muted"
            }`}
          >
            {characterCount}/280
          </span>
          {hasDraft && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void discardDraft()}
              aria-label="Discard post draft"
              className="rounded-full p-2 text-muted hover:bg-surface disabled:opacity-50"
            >
              <Trash2 aria-hidden="true" size={18} />
            </button>
          )}
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting && (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            )}
            {isSubmitting ? "Posting…" : "Post"}
          </button>
        </div>
      </div>
    </form>
  );
}

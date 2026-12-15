"use client";
import { ImageIcon, X } from "lucide-react";
import { useState } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";
// Collects post text and an optional local image preview before submission.
export default function PostComposer({
  onPost,
  replying,
  disabled = false,
  displayName = "Profile",
  avatarUrl = null,
}: {
  onPost?: (text: string, image?: string) => void;
  replying?: boolean;
  disabled?: boolean;
  displayName?: string;
  avatarUrl?: string | null;
}) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const pick = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImage(String(r.result));
    r.readAsDataURL(f);
  };
  return (
    <div className="flex gap-3 border-b border-line p-4">
      <DefaultAvatar src={avatarUrl} name={displayName} />
      <div className="min-w-0 flex-1">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          maxLength={280}
          rows={2}
          placeholder={
            disabled
              ? "Posting will be available in a later phase."
              : replying
                ? "Post your reply"
                : "What is happening?!"
          }
          aria-label="Post text"
          className="w-full resize-none bg-transparent text-xl outline-none"
        />
        {image && (
          <div className="relative">
            <img src={image} alt="Preview" className="rounded-2xl" />
            <button
              onClick={() => setImage(undefined)}
              aria-label="Remove image"
              className="absolute right-2 top-2 rounded-full bg-bg p-1"
            >
              <X />
            </button>
          </div>
        )}
        <div className="mt-2 flex items-center gap-3">
          {!replying && !disabled && (
            <label className="cursor-pointer text-brand">
              <ImageIcon />
              <input
                type="file"
                accept="image/*"
                disabled={disabled}
                className="sr-only"
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <span className="ml-auto text-muted">{text.length}/280</span>
          <button
            disabled={disabled || !text.trim() || !onPost}
            onClick={() => {
              if (!onPost || disabled) return;
              onPost(text.trim(), image);
              setText("");
              setImage(undefined);
            }}
            className="rounded-full bg-brand px-4 py-1.5 font-bold text-white disabled:opacity-50"
          >
            {replying ? "Reply" : "Post"}
          </button>
        </div>
      </div>
    </div>
  );
}

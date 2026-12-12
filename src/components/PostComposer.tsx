"use client";
import { ImageIcon, X } from "lucide-react";
import { useState } from "react";
export default function PostComposer({
  onPost,
  replying,
}: {
  onPost: (text: string, image?: string) => void;
  replying?: boolean;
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
    <div className="border-b border-line p-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={280}
        rows={2}
        placeholder={replying ? "Post your reply" : "What is happening?!"}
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
        {!replying && (
          <label className="cursor-pointer text-brand">
            <ImageIcon />
            <input
              type="file"
              accept="image/*"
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
          disabled={!text.trim()}
          onClick={() => {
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
  );
}

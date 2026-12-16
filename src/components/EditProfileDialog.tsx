"use client";

// Provides a keyboard-accessible profile editor and deferred avatar submission.
import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";
import { Button } from "@/components/ui/button";
import { useConfirmation } from "@/contexts/confirmation-context";
import {
  useRemoveAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from "@/hooks/useProfile";
import { MAX_AVATAR_BYTES } from "@/lib/avatar-constants";
import { profileEditSchema } from "@/lib/profile-schema";
import type { PublicProfileRow } from "@/types/database.types";

type FieldErrors = Partial<Record<"display_name" | "username" | "bio", string>>;

/**
 * Edits the current user's text profile and uploads/removes an avatar only on save.
 */
export default function EditProfileDialog({
  open,
  profile,
  onOpenChange,
}: {
  open: boolean;
  profile: PublicProfileRow;
  onOpenChange: (open: boolean) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useRemoveAvatar();
  const { confirm } = useConfirmation();
  const isProcessing =
    updateProfile.isPending || uploadAvatar.isPending || removeAvatar.isPending;
  const hasAvatar = Boolean(profile.avatar_url);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const usernameValue = username.trim().toLowerCase();
  const textChanged =
    displayName.trim() !== profile.display_name ||
    usernameValue !== profile.username ||
    bio !== (profile.bio ?? "");
  const dirty = textChanged || Boolean(file) || (removePhoto && Boolean(profile.avatar_url));

  /**
   * Confirms before discarding any local text or avatar selection changes.
   */
  function closeEditor() {
    if (isProcessing) return;
    if (!dirty) {
      onOpenChange(false);
      return;
    }
    void confirm({
      title: "Discard changes?",
      description: "Your unsaved profile changes will be lost.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      variant: "destructive",
    }).then((accepted) => {
      if (accepted) onOpenChange(false);
    });
  }

  /**
   * Confirms photo removal before staging it for the profile's Save action.
   */
  async function confirmPhotoRemoval() {
    const accepted = await confirm({
      title: "Remove photo?",
      description:
        "This will remove your current profile photo and replace it with the default avatar.",
      confirmLabel: "Remove",
      cancelLabel: "Cancel",
      variant: "destructive",
    });
    if (accepted) setRemovePhoto(true);
  }

  /**
   * Keeps a local preview only; the server validates the actual image on save.
   */
  function chooseFile(selected: File | undefined) {
    setErrorMessage("");
    setMessage("");
    if (!selected) return;
    if (selected.size > MAX_AVATAR_BYTES) {
      setErrorMessage("Choose an image smaller than 3 MB.");
      return;
    }
    setFile(selected);
    setRemovePhoto(false);
  }

  /**
   * Saves text first, then performs the separately authenticated avatar action.
   */
  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setErrorMessage("");
    setMessage("");

    const parsed = profileEditSchema.safeParse({
      display_name: displayName,
      username,
      bio,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "display_name" || field === "username" || field === "bio") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    let textWasSaved = false;
    try {
      if (textChanged) {
        await updateProfile.mutateAsync(parsed.data);
        textWasSaved = true;
        setDisplayName(parsed.data.display_name);
        setUsername(parsed.data.username);
      }

      if (file) {
        const result = await uploadAvatar.mutateAsync(file);
        setFile(null);
        setRemovePhoto(false);
        setMessage(result.warning ?? "Profile updated successfully.");
        return;
      }

      if (removePhoto && hasAvatar) {
        const result = await removeAvatar.mutateAsync();
        setRemovePhoto(false);
        setMessage(result.warning ?? "Profile updated successfully.");
        return;
      }

      setMessage("Profile updated successfully.");
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "Please try again.";
      setErrorMessage(
        textWasSaved
          ? `Your text changes were saved, but the avatar change failed. ${detail}`
          : detail,
      );
    }
  }

  const avatarSrc = previewUrl ?? (removePhoto ? null : profile.avatar_url);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-profile-title"
      onClose={() => onOpenChange(false)}
      onCancel={(event) => {
        if (isProcessing) {
          event.preventDefault();
        } else if (dirty) {
          event.preventDefault();
          closeEditor();
        }
      }}
      className="m-auto max-h-[90dvh] w-[min(100%-1rem,36rem)] overflow-y-auto rounded-2xl border border-line bg-bg p-0 text-text shadow-2xl backdrop:bg-black/60"
    >
      <form onSubmit={(event) => void saveProfile(event)}>
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-line bg-bg/95 p-4 backdrop-blur">
          <button
            type="button"
            disabled={isProcessing}
            onClick={closeEditor}
            aria-label="Close edit profile"
            className="rounded-full p-2 hover:bg-surface"
          >
            <X aria-hidden="true" size={20} />
          </button>
          <h2 id="edit-profile-title" className="flex-1 text-xl font-extrabold">
            Edit profile
          </h2>
          <Button type="submit" disabled={!dirty || isProcessing}>
            {isProcessing ? "Saving…" : "Save"}
          </Button>
        </header>

        <div className="space-y-5 p-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <DefaultAvatar
                src={avatarSrc}
                name={displayName || profile.display_name}
                className="size-20"
              />
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => inputRef.current?.click()}
                aria-label="Choose profile photo"
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white"
              >
                <Camera aria-hidden="true" />
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={isProcessing}
                onChange={(event) => {
                  chooseFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => inputRef.current?.click()}
                className="text-left font-bold text-brand"
              >
                {file ? "Replace photo" : "Upload photo"}
              </button>
              {file && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setFile(null)}
                  className="text-left text-sm text-muted"
                >
                  Cancel selection
                </button>
              )}
              {!file && hasAvatar && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    void confirmPhotoRemoval();
                    setMessage("");
                    setErrorMessage("");
                  }}
                  className="text-left text-sm text-red-500"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-muted">JPEG, PNG, or WebP. Maximum 3 MB.</p>

          <label className="block rounded-xl border border-line px-3 py-2 focus-within:border-brand">
            <span className="block text-xs text-muted">Name</span>
            <input
              autoComplete="name"
              maxLength={50}
              value={displayName}
              disabled={isProcessing}
              onChange={(event) => setDisplayName(event.target.value)}
              aria-invalid={Boolean(errors.display_name)}
              aria-describedby="display-name-count display-name-error"
              className="w-full bg-transparent py-1 outline-none"
            />
            <span id="display-name-count" className="block text-right text-xs text-muted">
              {displayName.length}/50
            </span>
            {errors.display_name && (
              <span id="display-name-error" className="block text-sm text-red-500">
                {errors.display_name}
              </span>
            )}
          </label>

          <label className="block rounded-xl border border-line px-3 py-2 focus-within:border-brand">
            <span className="block text-xs text-muted">Username</span>
            <span className="flex items-center gap-1">
              <span aria-hidden="true" className="text-muted">@</span>
              <input
                autoComplete="username"
                minLength={3}
                maxLength={20}
                value={username}
                disabled={isProcessing}
                onChange={(event) => setUsername(event.target.value.replace(/^@/, ""))}
                aria-invalid={Boolean(errors.username)}
                aria-describedby="username-count username-error"
                className="w-full bg-transparent py-1 outline-none"
              />
            </span>
            <span id="username-count" className="block text-right text-xs text-muted">
              {username.length}/20
            </span>
            {errors.username && (
              <span id="username-error" className="block text-sm text-red-500">
                {errors.username}
              </span>
            )}
          </label>

          <label className="block rounded-xl border border-line px-3 py-2 focus-within:border-brand">
            <span className="block text-xs text-muted">Bio</span>
            <textarea
              rows={4}
              maxLength={160}
              value={bio}
              disabled={isProcessing}
              onChange={(event) => setBio(event.target.value)}
              aria-invalid={Boolean(errors.bio)}
              aria-describedby="bio-count bio-error"
              className="w-full resize-y bg-transparent py-1 outline-none"
            />
            <span id="bio-count" className="block text-right text-xs text-muted">
              {bio.length}/160
            </span>
            {errors.bio && (
              <span id="bio-error" className="block text-sm text-red-500">
                {errors.bio}
              </span>
            )}
          </label>

          {isProcessing && (
            <p role="status" className="text-sm text-muted">
              {uploadAvatar.isPending
                ? "Uploading and saving avatar…"
                : removeAvatar.isPending
                  ? "Removing avatar…"
                  : "Saving profile…"}
            </p>
          )}
          {message && (
            <p role="status" aria-live="polite" className="text-sm text-brand">
              {message}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="text-sm text-red-500">
              {errorMessage}
            </p>
          )}
        </div>
      </form>
    </dialog>
  );
}

// Keeps all example account, post, and notice data isolated to Storybook.
import type { User } from "@/types";
import type { PostWithAuthor } from "@/lib/posts/contracts";
import type { ReplyWithAuthor } from "@/lib/replies/contracts";
import type { SocialNotification } from "@/lib/notifications/contracts";

export const storyUser: User = {
  id: "storybook-user",
  name: "Storybook Author",
  handle: "storybook",
  verified: false,
  avatar: null,
  bio: "",
};

const storyImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%231d9bf0'/%3E%3Ccircle cx='320' cy='180' r='86' fill='white'/%3E%3C/svg%3E";

export const storyPost: PostWithAuthor = {
  id: "storybook-post",
  user_id: storyUser.id,
  content: "A sample post used only to document the post component.",
  image_url: null,
  created_at: new Date(Date.now() - 15 * 60_000).toISOString(),
  engagement: {
    likeCount: 14,
    replyCount: 2,
    isLikedByViewer: false,
  },
  author: {
    id: storyUser.id,
    username: storyUser.handle,
    display_name: storyUser.name,
    avatar_url: null,
  },
  isOwner: false,
};

export const ownerStoryPost: PostWithAuthor = {
  ...storyPost,
  id: "storybook-owner-post",
  content: "This owner story exposes the post action menu.",
  isOwner: true,
};

export const likedStoryPost: PostWithAuthor = {
  ...storyPost,
  id: "storybook-liked-post",
  engagement: {
    likeCount: 128,
    replyCount: 14,
    isLikedByViewer: true,
  },
};

export const imageOnlyStoryPost: PostWithAuthor = {
  ...storyPost,
  id: "storybook-image-only-post",
  content: "",
  image_url: storyImage,
};

export const textAndImageStoryPost: PostWithAuthor = {
  ...storyPost,
  id: "storybook-text-image-post",
  content: "A post with both text and an image.",
  image_url: storyImage,
};

export const storyReply: ReplyWithAuthor = {
  id: "storybook-reply",
  post_id: storyPost.id,
  user_id: storyUser.id,
  content: "This reply is isolated to the Storybook examples.",
  created_at: new Date(Date.now() - 8 * 60_000).toISOString(),
  author: {
    id: storyUser.id,
    username: storyUser.handle,
    display_name: storyUser.name,
    avatar_url: storyUser.avatar,
  },
  isOwner: false,
};

export const storyNotification: SocialNotification = {
  id: "storybook-notification",
  recipientId: "storybook-recipient",
  actorId: storyUser.id,
  type: "like",
  postId: storyPost.id,
  isRead: false,
  createdAt: new Date(Date.now() - 4 * 60_000).toISOString(),
  actor: {
    id: storyUser.id,
    username: storyUser.handle,
    displayName: storyUser.name,
    avatarUrl: storyUser.avatar,
  },
  post: { id: storyPost.id, content: storyPost.content },
};

export const storyFollowNotification: SocialNotification = {
  ...storyNotification,
  id: "storybook-follow-notification",
  type: "follow",
  postId: null,
  post: null,
};

export const storyReplyNotification: SocialNotification = {
  ...storyNotification,
  id: "storybook-reply-notification",
  type: "reply",
};

export const storyDeletedPostNotification: SocialNotification = {
  ...storyNotification,
  id: "storybook-deleted-post-notification",
  type: "reply",
  postId: null,
  post: null,
};

/**
 * Creates a small valid PNG File for composer preview stories in the browser.
 */
export function createStoryImageFile(): File {
  const pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=";
  const bytes = Uint8Array.from(atob(pngBase64), (character) =>
    character.charCodeAt(0),
  );
  return new File([bytes], "storybook-preview.png", { type: "image/png" });
}

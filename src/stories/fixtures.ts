import type { Notice, Post, User } from "@/types";

export const storyUser: User = {
  id: "storybook-user",
  name: "Storybook Author",
  handle: "storybook",
  verified: false,
  avatar: null,
  bio: "",
};

export const storyPost: Post = {
  id: "storybook-post",
  authorId: storyUser.id,
  text: "A sample post used only to document the post component.",
  createdAt: Date.now() - 15 * 60_000,
  likes: 3,
  liked: false,
  replies: 1,
};

export const likedStoryPost: Post = {
  ...storyPost,
  id: "storybook-liked-post",
  liked: true,
};

export const storyNotice: Notice = {
  id: "storybook-notice",
  actorId: storyUser.id,
  kind: "reply",
  time: "15m",
  postId: storyPost.id,
};

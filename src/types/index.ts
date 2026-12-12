export interface User {
  id: string;
  name: string;
  handle: string;
  verified: boolean;
  avatar: string;
  bio: string;
  location: string;
}
export interface Post {
  id: string;
  authorId: string;
  text: string;
  image?: string;
  createdAt: number;
  likes: number;
  liked: boolean;
  replies: number;
}
export interface Reply {
  id: string;
  postId: string;
  authorId: string;
  text: string;
}
export interface Notice {
  id: string;
  actorId: string;
  kind: "follow" | "like" | "reply";
  time: string;
  postId?: string;
}

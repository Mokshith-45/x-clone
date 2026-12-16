// Contains typed Supabase rows and permissions used by profile, social, post, and notification data.
export type ProfileRow = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  avatar_public_id: string | null;
  created_at: string;
  updated_at: string;
};

export type PublicProfileRow = Pick<
  ProfileRow,
  "id" | "username" | "display_name" | "bio" | "avatar_url" | "created_at"
>;

export type FollowRow = {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
};

export type PostRow = {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  image_public_id: string | null;
  created_at: string;
  updated_at: string;
};

export type LikeRow = {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
};

export type ReplyRow = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export type NotificationType = "follow" | "like" | "reply";

export type NotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string;
  type: NotificationType;
  post_id: string | null;
  is_read: boolean;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: never;
        Update: Partial<
          Pick<ProfileRow, "username" | "display_name" | "bio" | "avatar_url" | "avatar_public_id">
        >;
        Relationships: [];
      };
      follows: {
        Row: FollowRow;
        Insert: Pick<FollowRow, "follower_id" | "following_id"> &
          Partial<Pick<FollowRow, "id" | "created_at">>;
        Update: never;
        Relationships: [];
      };
      posts: {
        Row: PostRow;
        Insert: Pick<PostRow, "user_id" | "content"> &
          Partial<
            Pick<
              PostRow,
              "id" | "image_url" | "image_public_id" | "created_at" | "updated_at"
            >
          >;
        Update: never;
          Relationships: [
            {
              foreignKeyName: "posts_user_id_fkey";
              columns: ["user_id"];
              isOneToOne: false;
              referencedRelation: "profiles";
              referencedColumns: ["id"];
            },
          ];
      };
      likes: {
          Row: LikeRow;
          Insert: Pick<LikeRow, "user_id" | "post_id"> &
            Partial<Pick<LikeRow, "id" | "created_at">>;
          Update: never;
          Relationships: [
            {
              foreignKeyName: "likes_user_id_fkey";
              columns: ["user_id"];
              isOneToOne: false;
              referencedRelation: "profiles";
              referencedColumns: ["id"];
            },
            {
              foreignKeyName: "likes_post_id_fkey";
              columns: ["post_id"];
              isOneToOne: false;
              referencedRelation: "posts";
              referencedColumns: ["id"];
            },
          ];
      };
      replies: {
          Row: ReplyRow;
          Insert: Pick<ReplyRow, "post_id" | "user_id" | "content"> &
            Partial<Pick<ReplyRow, "id" | "created_at">>;
          Update: never;
          Relationships: [
            {
              foreignKeyName: "replies_post_id_fkey";
              columns: ["post_id"];
              isOneToOne: false;
              referencedRelation: "posts";
              referencedColumns: ["id"];
            },
            {
              foreignKeyName: "replies_user_id_fkey";
              columns: ["user_id"];
              isOneToOne: false;
              referencedRelation: "profiles";
              referencedColumns: ["id"];
            },
          ];
      };
      notifications: {
          Row: NotificationRow;
          Insert: never;
          Update: Pick<NotificationRow, "is_read">;
          Relationships: [
            {
              foreignKeyName: "notifications_recipient_id_fkey";
              columns: ["recipient_id"];
              isOneToOne: false;
              referencedRelation: "profiles";
              referencedColumns: ["id"];
            },
            {
              foreignKeyName: "notifications_actor_id_fkey";
              columns: ["actor_id"];
              isOneToOne: false;
              referencedRelation: "profiles";
              referencedColumns: ["id"];
            },
            {
              foreignKeyName: "notifications_post_id_fkey";
              columns: ["post_id"];
              isOneToOne: false;
              referencedRelation: "posts";
              referencedColumns: ["id"];
            },
          ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

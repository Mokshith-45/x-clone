// Contains the typed Supabase table projections used by Phase 2 data access.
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

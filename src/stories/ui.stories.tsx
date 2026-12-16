// Documents reusable app components with isolated Storybook-only content.
import { useState } from "react";
import { useConfirmation, ConfirmationProvider } from "@/contexts/confirmation-context";
import { ToastProvider } from "@/contexts/toast-context";
import { Button } from "@/components/ui/button";
import DefaultAvatar from "@/components/DefaultAvatar";
import InfiniteScrollSentinel from "@/components/InfiniteScrollSentinel";
import LikeButton from "@/components/LikeButton";
import NotificationBadge from "@/components/NotificationBadge";
import NotificationFeed from "@/components/NotificationFeed";
import NotificationItem from "@/components/NotificationItem";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import PostSkeleton from "@/components/PostSkeleton";
import ReplyCard from "@/components/ReplyCard";
import ReplyComposer from "@/components/ReplyComposer";
import {
  createStoryImageFile,
  imageOnlyStoryPost,
  likedStoryPost,
  ownerStoryPost,
  storyDeletedPostNotification,
  storyFollowNotification,
  storyNotification,
  storyPost,
  storyReply,
  storyReplyNotification,
  storyUser,
  textAndImageStoryPost,
} from "@/stories/fixtures";
import type { SocialNotification } from "@/lib/notifications/contracts";

const meta = { title: "Components/Examples" };
export default meta;

function StoryProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmationProvider>{children}</ConfirmationProvider>
    </ToastProvider>
  );
}

function ConfirmationExample({
  variant = "default",
  loading = false,
}: {
  variant?: "default" | "destructive";
  loading?: boolean;
}) {
  const { confirm } = useConfirmation();
  return (
    <Button
      onClick={() =>
        void confirm({
          title: variant === "destructive" ? "Delete post?" : "Continue?",
          description: "This action can be cancelled before it is confirmed.",
          confirmLabel: variant === "destructive" ? "Delete" : "Continue",
          variant,
          onConfirm: loading
            ? () => new Promise((resolve) => window.setTimeout(resolve, 3000))
            : undefined,
        })
      }
    >
      Show confirmation
    </Button>
  );
}

function InteractiveLike({
  initialLiked = false,
  count = 14,
  pending = false,
}: {
  initialLiked?: boolean;
  count?: number;
  pending?: boolean;
}) {
  const [isLiked, setIsLiked] = useState(initialLiked);
  return (
    <LikeButton
      isLiked={isLiked}
      likeCount={count}
      isPending={pending}
      onLike={setIsLiked}
    />
  );
}

function NotificationFeedStory({
  notifications = [],
  isPending = false,
  isError = false,
}: {
  notifications?: SocialNotification[];
  isPending?: boolean;
  isError?: boolean;
}) {
  return (
    <NotificationFeed
      notifications={notifications}
      isPending={isPending}
      isError={isError}
      hasNextPage={false}
      isFetchingNextPage={false}
      isNextPageError={false}
      isMarkingRead={false}
      onMarkRead={async () => undefined}
      onRetry={() => undefined}
      onLoadMore={() => undefined}
    />
  );
}

const storyOnLike = () => undefined;
const missingAvatarNotification: SocialNotification = {
  ...storyNotification,
  actor: { ...storyNotification.actor, avatarUrl: null },
};

export const Buttons = () => (
  <div className="flex gap-2">
    <Button>Primary</Button>
    <Button variant="solid">Solid</Button>
    <Button variant="outline">Outline</Button>
    <Button variant="destructive">Destructive</Button>
    <Button disabled>Disabled</Button>
  </div>
);

export const EmptyPostComposer = () => (
  <StoryProviders>
    <PostComposer onPost={() => undefined} />
  </StoryProviders>
);
export const PostComposerWithText = () => (
  <StoryProviders>
    <PostComposer
      onPost={() => undefined}
      initialDraft={{ content: "A draft shown only in Storybook." }}
    />
  </StoryProviders>
);
export const PostComposerWithImage = () => (
  <StoryProviders>
    <PostComposer
      onPost={() => undefined}
      initialDraft={{
        content: "A post draft with an image.",
        image: createStoryImageFile(),
      }}
    />
  </StoryProviders>
);
export const CharacterLimitReached = () => (
  <StoryProviders>
    <PostComposer onPost={() => undefined} initialDraft={{ content: "x".repeat(281) }} />
  </StoryProviders>
);
export const PostSubmissionLoading = () => (
  <StoryProviders>
    <PostComposer onPost={() => undefined} isSubmitting />
  </StoryProviders>
);

export const LikeButtonNotLiked = () => <InteractiveLike />;
export const LikeButtonLiked = () => <InteractiveLike initialLiked />;
export const LikeButtonZeroLikes = () => <InteractiveLike count={0} />;
export const LikeButtonMultipleLikes = () => <InteractiveLike count={128} />;
export const LikeButtonPending = () => <InteractiveLike pending />;

export const TextOnlyPost = () => (
  <StoryProviders>
    <PostCard post={storyPost} onLike={storyOnLike} />
  </StoryProviders>
);
export const ImageOnlyPost = () => (
  <StoryProviders>
    <PostCard post={imageOnlyStoryPost} onLike={storyOnLike} />
  </StoryProviders>
);
export const TextAndImagePost = () => (
  <StoryProviders>
    <PostCard post={textAndImageStoryPost} onLike={storyOnLike} />
  </StoryProviders>
);
export const LikedPost = () => (
  <StoryProviders>
    <PostCard post={likedStoryPost} onLike={storyOnLike} />
  </StoryProviders>
);
export const PostWithMissingAvatar = () => (
  <StoryProviders>
    <PostCard post={storyPost} onLike={storyOnLike} />
  </StoryProviders>
);
export const PostOwnerActionMenu = () => (
  <StoryProviders>
    <PostCard
      post={ownerStoryPost}
      onLike={storyOnLike}
      onDelete={async () => undefined}
    />
  </StoryProviders>
);

export const EmptyReplyComposer = () => (
  <ReplyComposer
    username={storyUser.handle}
    displayName={storyUser.name}
    avatarUrl={storyUser.avatar}
    isSubmitting={false}
    onSubmit={async () => undefined}
  />
);
export const ReplyComposerWithText = () => (
  <ReplyComposer
    username={storyUser.handle}
    displayName={storyUser.name}
    avatarUrl={storyUser.avatar}
    initialContent="Thanks for sharing this."
    isSubmitting={false}
    onSubmit={async () => undefined}
  />
);
export const ReplyComposerAtCharacterLimit = () => (
  <ReplyComposer
    username={storyUser.handle}
    displayName={storyUser.name}
    avatarUrl={storyUser.avatar}
    initialContent={"x".repeat(280)}
    isSubmitting={false}
    onSubmit={async () => undefined}
  />
);
export const ReplyComposerPending = () => (
  <ReplyComposer
    username={storyUser.handle}
    displayName={storyUser.name}
    avatarUrl={storyUser.avatar}
    initialContent="A reply is being submitted."
    isSubmitting
    onSubmit={async () => undefined}
  />
);
export const ReplyComposerError = () => (
  <ReplyComposer
    username={storyUser.handle}
    displayName={storyUser.name}
    avatarUrl={storyUser.avatar}
    initialContent="This draft will remain if submission fails."
    isSubmitting={false}
    onSubmit={async () => {
      throw new Error("Unable to post your reply.");
    }}
  />
);

export const StandardReply = () => (
  <StoryProviders>
    <ReplyCard reply={storyReply} />
  </StoryProviders>
);
export const ReplyWithMissingAvatar = () => (
  <StoryProviders>
    <ReplyCard
      reply={{
        ...storyReply,
        author: { ...storyReply.author, avatar_url: null },
      }}
    />
  </StoryProviders>
);
export const ReplyOwnerActionMenu = () => (
  <StoryProviders>
    <ReplyCard
      reply={{ ...storyReply, isOwner: true }}
      onDelete={async () => undefined}
    />
  </StoryProviders>
);
export const LongReply = () => (
  <StoryProviders>
    <ReplyCard
      reply={{
        ...storyReply,
        content: "A very long reply ".repeat(24) + "https://example.com/a-long-url",
      }}
    />
  </StoryProviders>
);

export const NotificationFollow = () => (
  <NotificationItem
    notification={storyFollowNotification}
    onMarkRead={async () => undefined}
  />
);
export const NotificationLike = () => (
  <NotificationItem
    notification={storyNotification}
    onMarkRead={async () => undefined}
  />
);
export const NotificationReply = () => (
  <NotificationItem
    notification={storyReplyNotification}
    onMarkRead={async () => undefined}
  />
);
export const NotificationRead = () => (
  <NotificationItem
    notification={{ ...storyNotification, isRead: true }}
    onMarkRead={async () => undefined}
  />
);
export const NotificationUnread = NotificationLike;
export const NotificationDeletedPost = () => (
  <NotificationItem
    notification={storyDeletedPostNotification}
    onMarkRead={async () => undefined}
  />
);
export const NotificationMissingAvatar = () => (
  <NotificationItem
    notification={missingAvatarNotification}
    onMarkRead={async () => undefined}
  />
);

export const NotificationBadgeZero = () => (
  <div className="p-3 text-sm text-muted">
    <NotificationBadge count={0} />
    No unread notifications
  </div>
);
export const NotificationBadgeOne = () => (
  <span className="relative inline-flex p-3">
    <NotificationBadge count={1} />
    Notifications
  </span>
);
export const NotificationBadgeMultiple = () => (
  <span className="relative inline-flex p-3">
    <NotificationBadge count={12} />
    Notifications
  </span>
);
export const NotificationBadgeOver99 = () => (
  <span className="relative inline-flex p-3">
    <NotificationBadge count={128} />
    Notifications
  </span>
);

export const NotificationPageLoading = () => (
  <NotificationFeedStory isPending />
);
export const NotificationPageEmpty = () => <NotificationFeedStory />;
export const NotificationPageError = () => (
  <NotificationFeedStory isError />
);
export const NotificationPagePopulated = () => (
  <NotificationFeedStory
    notifications={[
      storyNotification,
      storyFollowNotification,
      storyReplyNotification,
      storyDeletedPostNotification,
    ]}
  />
);

export const PostLoadingSkeleton = () => <PostSkeleton />;
export const EmptyFeed = () => (
  <section className="flex max-w-lg flex-col items-center gap-3 p-8 text-center">
    <h2 className="text-2xl font-extrabold">Your timeline is waiting</h2>
    <p className="text-muted">Follow people to see their latest posts here.</p>
    <Button>Find people</Button>
  </section>
);
export const FeedError = () => (
  <section className="flex max-w-lg flex-col items-center gap-3 p-8 text-center">
    <h2 className="text-xl font-extrabold">Timeline unavailable</h2>
    <p className="text-muted">We couldn&apos;t load your timeline.</p>
    <Button variant="outline">Retry</Button>
  </section>
);
export const FeedLoadMore = () => (
  <InfiniteScrollSentinel
    hasNextPage
    isFetching={false}
    isError={false}
    onLoadMore={() => undefined}
  />
);

export const ConfirmationDefault = () => (
  <StoryProviders>
    <ConfirmationExample />
  </StoryProviders>
);
export const ConfirmationDestructive = () => (
  <StoryProviders>
    <ConfirmationExample variant="destructive" />
  </StoryProviders>
);
export const ConfirmationLoading = () => (
  <StoryProviders>
    <ConfirmationExample variant="destructive" loading />
  </StoryProviders>
);

export const AvatarFallback = () => (
  <DefaultAvatar src={null} name="Storybook User" className="size-16" />
);
export const AvatarWithImage = () => (
  <DefaultAvatar
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%231d9bf0'/%3E%3Ccircle cx='32' cy='24' r='12' fill='white'/%3E%3Cpath d='M8 62c2-16 12-24 24-24s22 8 24 24' fill='white'/%3E%3C/svg%3E"
    name="Storybook User"
    className="size-16"
  />
);
export const AvatarErrorFallback = () => (
  <DefaultAvatar
    src="/missing-storybook-avatar.png"
    name="Storybook User"
    className="size-16"
  />
);

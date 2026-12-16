// Documents shared UI components using isolated Storybook-only fixture content.
import DefaultAvatar from "@/components/DefaultAvatar";
import InlineNotice from "@/components/ui/InlineNotice";
import { Button } from "@/components/ui/button";
import NotificationItem from "@/components/NotificationItem";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import {
  likedStoryPost,
  storyNotice,
  storyPost,
  storyUser,
} from "@/stories/fixtures";
export default { title: "UI" };
const noop = () => {};
export const Buttons = () => (
  <div className="flex gap-2">
    <Button>Primary</Button>
    <Button variant="solid">Solid</Button>
    <Button variant="outline">Outline</Button>
    <Button disabled>Disabled</Button>
  </div>
);
export const Post = () => (
  <PostCard post={storyPost} author={storyUser} onLike={noop} />
);
export const LikedPost = () => (
  <PostCard post={likedStoryPost} author={storyUser} onLike={noop} />
);
export const Composer = () => <PostComposer onPost={noop} />;
export const Notification = () => (
  <NotificationItem notice={storyNotice} actor={storyUser} />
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
export const AuthFeedback = () => (
  <div className="mx-auto flex max-w-md flex-col gap-3 p-4">
    <InlineNotice
      tone="success"
      title="Email confirmed"
      message="Sign in with the email address you registered with."
    />
    <InlineNotice
      tone="info"
      title="Check your email"
      message="Follow the confirmation link before signing in."
    />
    <InlineNotice
      tone="error"
      title="Couldn't sign in"
      message="Check your email and password, then try again."
    />
  </div>
);
export const Colours = () => (
  <div className="flex gap-2">
    {[
      "bg-bg",
      "bg-surface",
      "bg-text",
      "bg-muted",
      "bg-line",
      "bg-brand",
      "bg-like",
    ].map((c) => (
      <div key={c} className="text-center">
        <div className={`size-16 border border-line ${c}`} />
        {c}
      </div>
    ))}
    <p className="text-3xl font-extrabold">Heading</p>
    <p>Body text</p>
  </div>
);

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

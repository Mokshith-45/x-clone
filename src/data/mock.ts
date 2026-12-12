import type { Notice, Post, Reply, User } from "@/types";
const u = (
  id: string,
  name: string,
  handle: string,
  n: number,
  verified = false,
): User => ({
  id,
  name,
  handle,
  verified,
  avatar: `https://i.pravatar.cc/96?img=${n}`,
  bio: `${name.split(" ")[0]} posts about work, code and city life.`,
  location: "Mumbai",
});
export const users: User[] = [
  u("me", "Demo User", "demo", 12),
  u("1", "Aisha Khan", "aishacodes", 5, true),
  u("2", "Rohan Mehta", "rohanm", 15),
  u("3", "Priya Nair", "priyadesigns", 9, true),
  u("4", "Kabir Das", "kabirbuilds", 33),
  u("5", "Sara Thomas", "sarat", 20),
  u("6", "Dev Patel", "devp", 51),
  u("7", "Meera Iyer", "meera_ml", 25, true),
  u("8", "Arjun Rao", "arjunruns", 60),
];
const ago = (m: number) => Date.now() - m * 60_000;
const rows: [string, string, boolean?][] = [
  ["me", "Trying out this new app. Say hello!"],
  [
    "1",
    "Shipped dark mode today. Half the work was finding the one hard-coded white.",
  ],
  [
    "3",
    "A good empty state tells you what to do next. “Nothing here” does not.",
    true,
  ],
  [
    "7",
    "My model hit 99% accuracy. Then I found the label column in the features.",
  ],
  ["2", "Local train, window seat, offline docs. Peak productivity."],
  ["4", "Deploy on day one. Future you will be grateful."],
  ["5", "Monsoon is over and I already miss the chai weather."],
  ["8", "10K this morning. Legs filed a formal complaint.", true],
  ["6", "TypeScript error messages are long because they care."],
];
export const posts: Post[] = [
  ...rows,
  ...rows.map(([a, t]) => [a, `From the archive: ${t}`] as [string, string]),
].map(([authorId, text, img], i) => ({
  id: `p${i}`,
  authorId,
  text,
  createdAt: ago(7 + i * 53),
  likes: (i * 37) % 211,
  liked: false,
  replies: 0,
  image: img && i < 8 ? `https://picsum.photos/seed/x${i}/800/450` : undefined,
}));
export const replies: Reply[] = [
  {
    id: "r1",
    postId: "p0",
    authorId: "1",
    text: "Welcome! Good to have you here.",
  },
  {
    id: "r2",
    postId: "p0",
    authorId: "2",
    text: "Hello from the local train.",
  },
  {
    id: "r3",
    postId: "p1",
    authorId: "4",
    text: "Which white was it in the end?",
  },
  {
    id: "r4",
    postId: "p3",
    authorId: "8",
    text: "Data leakage gets all of us once.",
  },
];
posts.forEach((p) => {
  p.replies = replies.filter((r) => r.postId === p.id).length;
});
/** who each user follows */
export const graph: Record<string, string[]> = {
  me: ["1", "3", "7"],
  "1": ["3", "7"],
  "2": ["me", "1"],
  "3": ["1"],
  "4": ["me", "7"],
  "5": ["3"],
  "6": ["2"],
  "7": ["1", "3"],
  "8": ["5"],
};
export const notices: Notice[] = [
  { id: "n1", actorId: "1", kind: "reply", time: "4m", postId: "p0" },
  { id: "n2", actorId: "3", kind: "like", time: "20m", postId: "p0" },
  { id: "n3", actorId: "4", kind: "follow", time: "2h" },
  { id: "n4", actorId: "2", kind: "follow", time: "1d" },
];

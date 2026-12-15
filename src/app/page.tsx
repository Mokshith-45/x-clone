import { redirect } from "next/navigation";
// Sends visitors to the demo sign-in screen when they open the root route.
export default function Page() {
  redirect("/login");
}

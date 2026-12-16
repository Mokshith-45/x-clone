// Routes a profile's followers to the shared, paginated relationship list.
import PeopleList from "@/components/PeopleList";

/**
 * Displays the selected profile's followers.
 */
export default function FollowersPage() {
  return <PeopleList direction="followers" />;
}

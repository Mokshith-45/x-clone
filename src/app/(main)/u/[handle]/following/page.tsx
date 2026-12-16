// Routes a profile's following list to the shared relationship list component.
import PeopleList from "@/components/PeopleList";

/**
 * Displays the accounts followed by the selected profile.
 */
export default function FollowingPage() {
  return <PeopleList direction="following" />;
}

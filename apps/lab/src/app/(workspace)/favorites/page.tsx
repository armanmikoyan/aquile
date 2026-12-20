import { Favorites } from "@/components/favorites";
import { firstMediaPage } from "@/lib/media/actions";

export const metadata = {
  title: "Favorites",
};

export default async function Page() {
  const { items, nextCursor } = await firstMediaPage("favorites");
  return <Favorites items={items} initialCursor={nextCursor} />;
}

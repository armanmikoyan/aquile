import { Assets } from "@/components/assets";
import { firstMediaPage } from "@/lib/media/actions";

export const metadata = {
  title: "Assets",
};

export default async function Page() {
  const { items: assets, nextCursor } = await firstMediaPage("assets");

  return <Assets assets={assets} initialCursor={nextCursor} />;
}

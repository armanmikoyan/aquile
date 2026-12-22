import { Home } from "@/components/home";
import { studioModels } from "@/lib/catalog/snapshot";
import { getSite } from "@/lib/site/query";

export const instant = true;

export default function Page() {
  return <Home site={getSite("home")} initialModels={studioModels} />;
}

import "server-only";
import { catalogSnapshot, studioModels } from "./snapshot";

export async function getCatalog() {
  return { offerings: catalogSnapshot, models: studioModels };
}

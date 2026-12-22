import "server-only";
import models from "./models.json";
import type { Offering } from "./types";
import { toModelOption } from "./utils";

export const catalogSnapshot = models as unknown as Offering[];
export const studioModels = catalogSnapshot.map(toModelOption);

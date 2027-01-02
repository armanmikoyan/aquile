export function promptRules(
  slug: string,
  task: string | null,
  inputs: readonly { role: string }[],
  text: string | null,
): { required: boolean; error: string | null };
export function inputSizing(slug: string, inputs: readonly { role: string }[]): "dimensions" | "resolution" | "source";

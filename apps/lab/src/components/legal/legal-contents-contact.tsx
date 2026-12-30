import { LEGAL_COPY } from "./constants";
import type { LegalContentsContactProps } from "./types";

export function LegalContentsContact({ contactEmail }: LegalContentsContactProps) {
  return (
    <div className="mt-4 border-t border-border pt-3 detail-text">
      <p>{LEGAL_COPY.contactNote}</p>
      <a
        href={`mailto:${contactEmail}`}
        className="mt-1 block text-muted-foreground transition-colors hover:text-foreground"
      >
        {contactEmail}
      </a>
    </div>
  );
}

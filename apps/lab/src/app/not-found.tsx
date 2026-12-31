import { Link } from "@/components/link";
import { Button } from "@/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-page text-center">
      <h1 className="section-title">Page not found</h1>
      <p className="description-text">This page may have moved or been removed.</p>
      <Button asChild className="mt-2">
        <Link href="/">Back to Home</Link>
      </Button>
    </main>
  );
}

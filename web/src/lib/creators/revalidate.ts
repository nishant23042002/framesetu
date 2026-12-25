import "server-only";
import { revalidatePath, updateTag } from "next/cache";

/**
 * Call after anything the public website shows has changed: a creator's visibility, profile, photos or logo, or
 * the categories, places and styles. Server Actions only (updateTag makes the very next request fresh).
 */
export function publicSiteChanged(): void {
  updateTag("catalog");
  revalidatePath("/", "layout");
}

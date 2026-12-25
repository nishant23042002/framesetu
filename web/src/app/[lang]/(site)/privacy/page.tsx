import { DocPage, docMetadata } from "@/components/docs/DocPage";

export const generateMetadata = () => docMetadata("privacy");

export default function PrivacyPage() {
  return <DocPage slug="privacy" />;
}

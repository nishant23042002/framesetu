import { DocPage, docMetadata } from "@/components/docs/DocPage";

export const generateMetadata = () => docMetadata("terms");

export default function TermsPage() {
  return <DocPage slug="terms" />;
}

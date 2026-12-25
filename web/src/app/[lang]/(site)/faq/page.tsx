import { DocPage, docMetadata } from "@/components/docs/DocPage";

export const generateMetadata = () => docMetadata("faq");

export default function FaqPage() {
  return <DocPage slug="faq" />;
}

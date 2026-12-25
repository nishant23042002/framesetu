import { DocPage, docMetadata } from "@/components/docs/DocPage";

export const generateMetadata = () => docMetadata("cookies");

export default function CookiesPage() {
  return <DocPage slug="cookies" />;
}

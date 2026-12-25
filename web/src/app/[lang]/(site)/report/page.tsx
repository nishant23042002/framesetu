import { ReportForm } from "@/components/creator/ReportButton";
import { reportLabels } from "@/components/creator/report-labels";
import { DocPage, docMetadata } from "@/components/docs/DocPage";
import { getTranslator } from "@/i18n/messages";
import { getDirectory } from "@/lib/catalog";

export const generateMetadata = () => docMetadata("report");

export default async function ReportPage() {
  const { t } = await getTranslator();
  const { listings } = await getDirectory();
  const pages = listings.map((l) => ({ id: l.card.id, name: l.card.name })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <DocPage slug="report">
      <div className="cs-rep dc-form">
        <ReportForm targetType="creator" targetId="" labels={reportLabels(t)} pages={pages} />
      </div>
    </DocPage>
  );
}

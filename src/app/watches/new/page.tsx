import { WatchForm } from "@/components/WatchForm";
import { PageHeader } from "@/components/layout/PageHeader";

export default function NewWatchPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <PageHeader
        title="Nové sledovanie"
        description="Nastav kategóriu a filtre pre monitorovanie"
      />
      <WatchForm />
    </div>
  );
}

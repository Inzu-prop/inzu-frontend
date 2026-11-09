import { Button } from "@/components/base/buttons/button";

export function ListError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section role="alert" className="flex flex-col items-start gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
      <p className="text-body-regular text-text-error-primary">{message}</p>
      <Button variant="secondary" size="small" onClick={onRetry}>Try again</Button>
    </section>
  );
}

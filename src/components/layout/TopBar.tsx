import { LiveIndicator } from "@/components/shared/LiveIndicator";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

interface TopBarProps {
  title: string;
}

export function TopBar({ title }: TopBarProps) {
  return (
    <header className="flex items-center justify-between h-14 px-6 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shrink-0">
      <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <LiveIndicator />
      </div>
    </header>
  );
}

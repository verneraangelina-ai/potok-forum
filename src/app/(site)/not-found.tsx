import { Home, SearchX } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default function SiteNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Страница не найдена"
      description="Возможно, её удалили или адрес набран с ошибкой."
      action={
        <Button variant="outline" asChild>
          <Link href="/">
            <Home />
            На главную
          </Link>
        </Button>
      }
    />
  );
}

import { Link, useLocation } from "wouter";
import { BookOpen, BarChart3, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", icon: BookOpen, label: "Уроки" },
  { href: "/progress", icon: BarChart3, label: "Прогресс" },
  { href: "/achievements", icon: Trophy, label: "Награды" },
];

export default function MobileNav() {
  const [location] = useLocation();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border"
      data-testid="mobile-nav"
    >
      <div className="max-w-lg mx-auto flex items-center justify-around px-2 py-1.5 mobile-nav-safe">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? location === "/" || location.startsWith("/lesson")
              : location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <button
                className={cn(
                  "flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all min-w-[64px]",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon
                  className={cn(
                    "w-5 h-5 transition-transform",
                    isActive && "scale-110"
                  )}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <span className="text-[11px] font-medium leading-tight">
                  {item.label}
                </span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

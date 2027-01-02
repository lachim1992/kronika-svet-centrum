import { useEffect, useRef } from "react";
import { DropdownMenu, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { LayoutGrid, BarChart3, BookOpen, Brain, Crown, FlaskConical, Globe, Home, Map, Newspaper, Shield, Swords, Timer, Trophy, Wrench, Zap, BookMarked } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSandboxMode } from "@/hooks/useSandboxMode";
import type { TabId } from "./BottomNav";

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  showDevTab?: boolean;
  showPersistentTab?: boolean;
}

const baseItems: Array<{ id: TabId; label: string; icon: React.ElementType }> = [
  { id: "worldmap", label: "Mapa", icon: Map },
  { id: "home", label: "Přehled", icon: Home },
  { id: "realm", label: "Správa říše", icon: Shield },
  { id: "army", label: "Armáda", icon: Swords },
  { id: "economy", label: "Ekonomika", icon: BarChart3 },
  { id: "world", label: "Svět", icon: Globe },
  { id: "council", label: "Rada", icon: Crown },
  { id: "atlas", label: "Atlas", icon: BookMarked },
  { id: "chronicles", label: "Kroniky", icon: BookOpen },
  { id: "feed", label: "Události a tvorba", icon: Newspaper },
  { id: "wiki", label: "ChroWiki", icon: BookOpen },
  { id: "games", label: "Sport a hry", icon: Trophy },
  { id: "engine", label: "Simulace a zákony", icon: Zap },
];

const primary = new Set<TabId>(["worldmap", "home", "realm", "army", "economy", "world", "council"]);
const records = new Set<TabId>(["atlas", "chronicles", "feed", "wiki", "codex"]);

export default function MapTopNav({ activeTab, onTabChange, showDevTab, showPersistentTab }: Props) {
  const { sandbox, toggleSandbox, setSandbox } = useSandboxMode();
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    const selected = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !selected) return;
    const bounds = row.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.left < bounds.left || item.right > bounds.right) {
      row.scrollLeft += item.left - bounds.left + (item.width - bounds.width) / 2;
    }
  }, [activeTab, showDevTab, showPersistentTab]);

  const items = [
    ...baseItems,
    ...(showPersistentTab ? [{ id: "persistent" as TabId, label: "Persistent", icon: Timer }] : []),
    ...(showDevTab ? [{ id: "dev" as TabId, label: "Dev", icon: Wrench }, { id: "ailab" as TabId, label: "AI Lab", icon: Brain }] : []),
  ];

  const groups = [
    { title: "Řízení říše", links: items.filter(item => primary.has(item.id)) },
    { title: "Záznamy a znalosti", links: items.filter(item => records.has(item.id)) },
    { title: "Další moduly", links: items.filter(item => !primary.has(item.id) && !records.has(item.id)) },
  ];
  const visible = items.filter(item => primary.has(item.id) || item.id === activeTab);

  useEffect(() => {
    if (!showDevTab && sandbox) setSandbox(false);
  }, [sandbox, setSandbox, showDevTab]);

  return (
    <nav className="map-command-nav" aria-label="Herní moduly">
      <div className="flex h-10 items-center gap-1 px-1 md:px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" aria-label="Všechny herní moduly"
              className="h-8 shrink-0 gap-1 px-2 text-xs text-primary">
              <LayoutGrid className="h-4 w-4" /><span className="hidden sm:inline">Menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="z-[100] max-h-[75dvh] w-56 overflow-y-auto">
            {groups.map(group => (
              <div key={group.title}>
                <DropdownMenuLabel className="text-xs text-muted-foreground">{group.title}</DropdownMenuLabel>
                {group.links.map(({ id, label, icon: Icon }) => (
                  <DropdownMenuItem key={id} onSelect={() => onTabChange(id)}
                    aria-current={activeTab === id ? "page" : undefined}
                    className={cn("gap-2 py-2", activeTab === id && "bg-primary/15 text-primary")}>
                    <Icon className="h-4 w-4" />{label}
                  </DropdownMenuItem>
                ))}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div ref={strip} className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-hide">
        {visible.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <Button
              key={id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onTabChange(active && id !== "worldmap" ? "worldmap" : id)}
              aria-pressed={active}
              title={active && id !== "worldmap" ? `Zavřít ${label}` : `Otevřít ${label}`}
              className={cn(
                "group relative h-8 shrink-0 gap-1.5 rounded-md border px-2 text-xs font-medium tracking-normal transition-all",
                active
                  ? "border-primary/55 bg-primary/15 text-primary shadow-[inset_0_-2px_0_hsl(var(--primary))]"
                  : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.2 : 1.5} />
              <span>{label}</span>
            </Button>
          );
        })}
        </div>
        {showDevTab && <div className="ml-auto flex shrink-0 items-center pl-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleSandbox}
            aria-label="Testovací režim"
            aria-pressed={sandbox}
            title={sandbox
              ? "Testovací režim je zapnutý: stavby a úpravy nic nestojí a dokončí se hned"
              : "Zapnout testovací režim: stavby a úpravy bez nákladů a čekání"}
            className={cn(
              "h-7 shrink-0 gap-1.5 rounded-md border px-2 text-[10px] font-medium transition-all",
              sandbox
                ? "border-amber-400/60 bg-amber-400/15 text-amber-300"
                : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <FlaskConical className="h-3.5 w-3.5" strokeWidth={sandbox ? 2.2 : 1.5} />
            <span className="hidden lg:inline">{sandbox ? "Test: zapnuto" : "Test režim"}</span>
          </Button>
        </div>}
      </div>
    </nav>
  );
}

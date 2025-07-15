import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface MatchFiltersProps {
  activeFilter: "all" | "live" | "upcoming" | "finished";
  onFilterChange: (filter: "all" | "live" | "upcoming" | "finished") => void;
  liveCount: number;
  upcomingCount: number;
}

const MatchFilters = ({ activeFilter, onFilterChange, liveCount, upcomingCount }: MatchFiltersProps) => {
  const filters = [
    { key: "all", label: "Tous", count: null },
    { key: "live", label: "En Direct", count: liveCount },
    { key: "upcoming", label: "À Venir", count: upcomingCount },
    { key: "finished", label: "Terminés", count: null }
  ] as const;

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 px-4">
      {filters.map((filter) => (
        <Button
          key={filter.key}
          variant={activeFilter === filter.key ? "default" : "outline"}
          size="sm"
          onClick={() => onFilterChange(filter.key)}
          className={`min-w-fit whitespace-nowrap ${
            activeFilter === filter.key 
              ? "bg-primary text-primary-foreground" 
              : "hover:bg-primary hover:text-primary-foreground"
          }`}
        >
          {filter.label}
          {filter.count !== null && filter.count > 0 && (
            <Badge 
              variant="secondary" 
              className={`ml-2 text-xs ${
                activeFilter === filter.key 
                  ? "bg-primary-foreground text-primary" 
                  : "bg-secondary"
              }`}
            >
              {filter.count}
            </Badge>
          )}
        </Button>
      ))}
    </div>
  );
};

export default MatchFilters;
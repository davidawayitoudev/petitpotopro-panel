import { Loader } from "lucide-react";

type LoadingDataProps = {
  message?: string;
};

export function LoadingData({ message = "Chargement des données..." }: LoadingDataProps) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <Loader className="w-10 h-10 animate-spin text-[hsl(var(--primary))] mx-auto mb-3" />
        <p className="text-sm text-[#64748B]">{message}</p>
      </div>
    </div>
  );
}

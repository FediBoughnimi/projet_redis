import { Button } from "@/components/ui/button";
import { Vote, Sparkles } from "lucide-react";

interface VoteOptionProps {
  id: string;
  name: string;
  onVote: (id: string) => void;
  isLoading: boolean;
  index: number;
}

// Individual voting option with vote button and hover effects
const VoteOption = ({ id, name, onVote, isLoading, index }: VoteOptionProps) => {
  return (
    <div 
      className={`
        group relative flex items-center justify-between p-5 
        bg-card rounded-xl border border-border 
        hover:border-primary/40 hover:shadow-glow
        transition-all duration-300 ease-out
        opacity-0 animate-fade-in-up
      `}
      style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'forwards' }}
    >
      {/* Gradient accent line on hover */}
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl gradient-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>
        <span className="font-semibold text-foreground text-lg">{name}</span>
      </div>
      
      <Button
        onClick={() => onVote(id)}
        disabled={isLoading}
        className="
          gap-2 gradient-primary text-white border-0
          hover:opacity-90 hover:scale-105
          active:scale-95
          transition-all duration-200
          shadow-lg shadow-primary/25
        "
      >
        <Vote className="h-4 w-4" />
        Vote
      </Button>
    </div>
  );
};

export default VoteOption;

import { Trophy, Medal, Award } from "lucide-react";

interface ResultItemProps {
  rank: number;
  name: string;
  votes: number;
  maxVotes: number;
  index: number;
  isWinner?: boolean;
}

// Individual result item showing rank, name, votes, and animated progress bar
const ResultItem = ({ rank, name, votes, maxVotes, index, isWinner = false }: ResultItemProps) => {
  // Calculate percentage for progress bar (avoid division by zero)
  const percentage = maxVotes > 0 ? (votes / maxVotes) * 100 : 0;

  // Get rank icon and styling for top 3
  const getRankDisplay = () => {
    switch (rank) {
      case 1:
        return {
          icon: <Trophy className="h-5 w-5" />,
          bg: "bg-gradient-to-br from-yellow-400 to-amber-500",
          text: "text-white",
          glow: "shadow-lg shadow-yellow-400/30"
        };
      case 2:
        return {
          icon: <Medal className="h-5 w-5" />,
          bg: "bg-gradient-to-br from-gray-300 to-gray-400",
          text: "text-gray-700",
          glow: "shadow-lg shadow-gray-400/30"
        };
      case 3:
        return {
          icon: <Award className="h-5 w-5" />,
          bg: "bg-gradient-to-br from-amber-600 to-amber-700",
          text: "text-white",
          glow: "shadow-lg shadow-amber-600/30"
        };
      default:
        return {
          icon: <span className="text-sm font-bold">{rank}</span>,
          bg: "bg-muted",
          text: "text-muted-foreground",
          glow: ""
        };
    }
  };

  const rankStyle = getRankDisplay();

  return (
    <div 
      className={`
        p-5 bg-card rounded-xl border transition-all duration-300
        hover:shadow-soft opacity-0 animate-fade-in-up
        ${isWinner 
          ? 'border-yellow-400/50 bg-gradient-to-br from-yellow-50/50 to-amber-50/30 dark:from-yellow-950/20 dark:to-amber-950/10 shadow-lg shadow-yellow-400/20' 
          : 'border-border'
        }
      `}
      style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-center gap-4 mb-3">
        {/* Rank badge */}
        <div className={`
          flex items-center justify-center w-10 h-10 rounded-full 
          ${rankStyle.bg} ${rankStyle.text} ${rankStyle.glow}
          transition-transform duration-300 hover:scale-110
        `}>
          {rankStyle.icon}
        </div>
        
        {/* Name with Winner badge */}
        <div className="flex items-center gap-2 flex-1">
          <span className="font-semibold text-foreground text-lg">{name}</span>
          {isWinner && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-white text-xs font-bold shadow-md">
              🏆 Winner
            </span>
          )}
        </div>
        
        {/* Vote count badge */}
        <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary">
          <span className="text-sm font-bold gradient-text">{votes}</span>
          <span className="text-xs text-muted-foreground">votes</span>
        </div>
      </div>
      
      {/* Animated progress bar */}
      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full gradient-primary rounded-full animate-progress"
          style={{ 
            width: `${percentage}%`,
            animationDelay: `${index * 0.1 + 0.3}s`
          }}
        />
      </div>
    </div>
  );
};

export default ResultItem;

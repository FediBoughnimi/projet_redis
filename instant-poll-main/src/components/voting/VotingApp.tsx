import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, BarChart3, Vote, Zap, Sparkles, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import VoteOption from "./VoteOption";
import ResultItem from "./ResultItem";
import {
  fetchOptions,
  fetchResults,
  submitVote,
  fetchHistory,
  simulateVotes,
  VotingOption,
  VoteResult,
  VoteHistory,
} from "@/hooks/useVotingApi";

const VotingApp = () => {
  const [options, setOptions] = useState<VotingOption[]>([]);
  const [results, setResults] = useState<VoteResult[]>([]);
  const [history, setHistory] = useState<VoteHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Load initial data from API
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch options, results, and history in parallel
      const [optionsData, resultsData, historyData] = await Promise.all([
        fetchOptions(),
        fetchResults(),
        fetchHistory(),
      ]);
      setOptions(optionsData);
      setResults(resultsData);
      setHistory(historyData);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load data";
      setError(message);
      toast({
        title: "Connection Error",
        description: "Could not connect to backend. Make sure your API is running.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Load results only (for auto-refresh)
  const loadResults = useCallback(async () => {
    try {
      const resultsData = await fetchResults();
      setResults(resultsData);
    } catch (err) {
      // Silently fail for auto-refresh to avoid spamming error toasts
      console.error("Failed to refresh results:", err);
    }
  }, []);

  // Load vote history from Redis LIST
  // Redis LIST maintains chronological order of all votes
  const loadHistory = useCallback(async () => {
    try {
      const historyData = await fetchHistory();
      setHistory(historyData);
    } catch (err) {
      // Silently fail for auto-refresh to avoid spamming error toasts
      console.error("Failed to refresh history:", err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-refresh results every 3 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      loadResults();
    }, 1500);

    // Cleanup interval on unmount
    return () => {
      clearInterval(intervalId);
    };
  }, [loadResults]);

  // Auto-refresh history every 5 seconds
  // Redis LIST allows efficient retrieval of chronological vote history
  useEffect(() => {
    const intervalId = setInterval(() => {
      loadHistory();
    }, 5000);

    // Cleanup interval on unmount
    return () => {
      clearInterval(intervalId);
    };
  }, [loadHistory]);

  // Handle simulation (demo mode - simulates 100 votes)
  const handleSimulate = async () => {
    setIsSimulating(true);
    try {
      await simulateVotes();
      toast({
        title: "🎬 Simulation démarrée!",
        description: "100 votes sont en cours de simulation...",
      });
    } catch (err) {
      setIsSimulating(false);
      toast({
        title: "Simulation échouée",
        description: "Impossible de démarrer la simulation. Veuillez réessayer.",
        variant: "destructive",
      });
    }
    // Note: isSimulating is set to false by the polling effect after completion
  };

  // Fast polling during simulation (every 500ms)
  // Updates results in real-time during demo mode
  useEffect(() => {
    if (!isSimulating) return;

    const intervalId = setInterval(async () => {
      try {
        const newResults = await fetchResults();
        setResults(newResults);
        
        // Also refresh history to see new votes
        const newHistory = await fetchHistory();
        setHistory(newHistory);
      } catch (err) {
        console.error("Failed to refresh results during simulation:", err);
      }
    }, 500);

    // Stop simulation after 15 seconds (enough time for 100 votes to be processed)
    const timeoutId = setTimeout(() => {
      setIsSimulating(false);
      toast({
        title: "✅ Simulation terminée!",
        description: "La simulation de 100 votes est terminée.",
      });
    }, 15000);

    return () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, [isSimulating, toast]);

  // Handle voting
  const handleVote = async (optionId: string) => {
    setIsVoting(true);
    try {
      await submitVote(optionId);
      // Refresh results and history after voting
      // Redis LIST stores the new vote, updating the chronological history
      const [newResults, newHistory] = await Promise.all([
        fetchResults(),
        fetchHistory(),
      ]);
      setResults(newResults);
      setHistory(newHistory);
      toast({
        title: "🎉 Vote submitted!",
        description: "Your vote has been recorded successfully.",
      });
    } catch (err) {
      toast({
        title: "Vote failed",
        description: "Could not submit your vote. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsVoting(false);
    }
  };

  // Get max votes for progress bar calculation
  const maxVotes = results.length > 0 ? Math.max(...results.map((r) => r.votes)) : 0;
  
  // Identify the winner (option with the most votes)
  // The winner is automatically updated when results change
  const getWinnerId = (): string | null => {
    if (results.length === 0 || maxVotes === 0) return null;
    const winner = results.find((r) => r.votes === maxVotes);
    return winner?.id || null;
  };
  const winnerId = getWinnerId();

  return (
    <div className="min-h-screen bg-background p-6 md:p-10">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="relative max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-sm font-medium text-secondary-foreground mb-4">
            <Zap className="h-4 w-4 text-primary" />
            Real-Time Voting
          </div>
          <h1 className="text-4xl md:text-5xl font-bold">
            <span className="gradient-text">Cast Your Vote</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Make your choice and watch the results update instantly
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex justify-center gap-4 flex-wrap animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <Button
            onClick={loadData}
            disabled={isLoading || isSimulating}
            variant="outline"
            className="gap-2 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Data
          </Button>
          <Button
            onClick={handleSimulate}
            disabled={isLoading || isSimulating || isVoting}
            variant="default"
            className="gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-300"
          >
            {isSimulating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Simulation en cours...
              </>
            ) : (
              <>
                🎬 Simuler 100 votes
              </>
            )}
          </Button>
        </div>

        {/* Error state */}
        {error && (
          <Card className="border-destructive/50 bg-destructive/5 animate-scale-in">
            <CardContent className="pt-6">
              <p className="text-destructive text-center">
                {error}. Make sure your backend is running at{" "}
                <code className="bg-destructive/10 px-2 py-1 rounded font-mono text-sm">
                  http://localhost:5000
                </code>
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Voting Options */}
          <Card className="border-0 shadow-soft bg-card/80 backdrop-blur-sm animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <Vote className="h-5 w-5 text-white" />
                </div>
                Vote Now
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading && options.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="inline-flex items-center gap-2 text-muted-foreground">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Loading options...
                  </div>
                </div>
              ) : options.length === 0 ? (
                <div className="py-8 text-center">
                  <Sparkles className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-muted-foreground">No voting options available</p>
                </div>
              ) : (
                options.map((option, index) => (
                  <VoteOption
                    key={option.id}
                    id={option.id}
                    name={option.name}
                    onVote={handleVote}
                    isLoading={isVoting}
                    index={index}
                  />
                ))
              )}
            </CardContent>
          </Card>

          {/* Results */}
          <Card className="border-0 shadow-soft bg-card/80 backdrop-blur-sm animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
                Live Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading && results.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="inline-flex items-center gap-2 text-muted-foreground">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Loading results...
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="py-8 text-center">
                  <BarChart3 className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-muted-foreground">No votes yet</p>
                </div>
              ) : (
                results.map((result, index) => (
                  <ResultItem
                    key={result.id}
                    rank={index + 1}
                    name={result.name}
                    votes={result.votes}
                    maxVotes={maxVotes}
                    index={index}
                    isWinner={result.id === winnerId}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Vote History - Redis LIST stores chronological vote order */}
        <Card className="border-0 shadow-soft bg-card/80 backdrop-blur-sm animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Clock className="h-5 w-5 text-white" />
              </div>
              🕒 Vote History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {isLoading && history.length === 0 ? (
              <div className="py-8 text-center">
                <div className="inline-flex items-center gap-2 text-muted-foreground">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading history...
                </div>
              </div>
            ) : history.length === 0 ? (
              <div className="py-8 text-center">
                <Clock className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-muted-foreground">No votes recorded yet</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {history.map((item, index) => (
                  <div
                    key={`${item.timestamp}-${index}`}
                    className="flex items-center justify-between p-3 bg-card rounded-lg border border-border hover:border-primary/40 transition-all duration-200"
                  >
                    <span className="font-medium text-foreground">{item.option}</span>
                    <span className="text-sm text-muted-foreground">
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* API info footer */}
        <Card className="border-0 bg-muted/30 backdrop-blur-sm animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <CardContent className="py-4">
            <p className="text-sm text-muted-foreground text-center">
              📡 Expecting REST API at{" "}
              <code className="bg-background px-2 py-1 rounded font-mono text-xs">
                localhost:5000
              </code>{" "}
              → endpoints:{" "}
              <code className="text-primary">GET /options</code>,{" "}
              <code className="text-primary">POST /vote</code>,{" "}
              <code className="text-primary">GET /results</code>,{" "}
              <code className="text-primary">GET /history</code>,{" "}
              <code className="text-primary">POST /simulate</code>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VotingApp;

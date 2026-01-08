// Custom hook for voting API integration
// Configure this base URL to point to your Flask/Redis backend
const API_BASE_URL = "http://localhost:5000";

export interface VotingOption {
  id: string;
  name: string;
}

export interface VoteResult {
  id: string;
  name: string;
  votes: number;
}

export interface VoteHistory {
  option: string;
  timestamp: number;
}

// Fetches available voting options from the backend
// Endpoint: GET /options
// Backend returns: [{ name: string, description: string }]
export async function fetchOptions(): Promise<VotingOption[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/options`);
    if (!response.ok) {
      throw new Error(`Failed to fetch options: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    // Transform backend response to VotingOption format
    // Use name as id since it's unique and stable
    return data.map((item: { name: string; description: string }) => ({
      id: item.name,
      name: item.name,
    }));
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to fetch options");
  }
}

// Submits a vote for a specific option
// Endpoint: POST /vote
// Backend expects: { option: string }
export async function submitVote(optionName: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ option: optionName }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to submit vote: ${response.status} ${response.statusText} - ${errorText}`);
    }
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to submit vote");
  }
}

// Fetches ranked results sorted by vote count
// Endpoint: GET /results
// Backend returns: [{ value: string, score: number }]
export async function fetchResults(): Promise<VoteResult[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/results`);
    if (!response.ok) {
      throw new Error(`Failed to fetch results: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    // Transform backend response to VoteResult format
    // Map value -> name, score -> votes, use value as id
    return data.map((item: { value: string; score: number }) => ({
      id: item.value,
      name: item.value,
      votes: item.score,
    }));
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to fetch results");
  }
}

// Fetches vote history from Redis LIST
// Endpoint: GET /history
// Backend returns: [{ option: string, timestamp: number }]
// Redis LIST (vote:history) maintains chronological order of all votes
// LPUSH adds votes to the beginning, LRANGE retrieves the most recent entries
export async function fetchHistory(): Promise<VoteHistory[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/history`);
    if (!response.ok) {
      throw new Error(`Failed to fetch history: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    return data as VoteHistory[];
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to fetch history");
  }
}

// Simulates 100 votes (demo mode)
// Endpoint: POST /simulate
// Backend simulates 100 random votes with delays, updating Redis in real-time
export async function simulateVotes(): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to simulate votes: ${response.status} ${response.statusText} - ${errorText}`);
    }
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to simulate votes");
  }
}

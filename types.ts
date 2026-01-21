
export interface GroundingSource {
  title: string;
  uri: string;
}

export interface NewsArticle {
  id: string;
  content: string;
  timestamp: number;
  sources: GroundingSource[];
  topic: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: GroundingSource[];
  isLoading?: boolean;
  timestamp?: number;
}

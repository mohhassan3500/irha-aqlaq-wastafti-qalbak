export type MadhabKey = 'hanafi' | 'maliki' | 'shafii' | 'hanbali';

export type FiqhCategory =
  | 'عقيدة وآداب'
  | 'البدع في عصرنا اليوم'
  | 'قضايا طبية معاصرة'
  | 'معاملات مالية'
  | 'تقنية ورقمية'
  | 'آداب وأخلاق'
  | 'أسرة ومرأة'
  | 'فنون وترفيه'
  | 'عادات ومجتمع'
  | 'عبادات وطهارة';

export interface MadhabOpinion {
  madhabKey: MadhabKey;
  madhabName: string;
  imamName: string;
  rulingSummary: string;
  explanation: string;
  evidenceText: string;
  evidenceSource: string;
  egyptianAudioScript: string;
  /** Optional direct MP3 URL for natural Egyptian Arabic audio; falls back to browser speechSynthesis when null */
  audioUrl: string | null;
}

export interface FiqhIssue {
  id: string;
  title: string;
  category: FiqhCategory;
  summary: string;
  keywords: string[];
  opinions: MadhabOpinion[];
}

export interface FiqhDatasetResponse {
  source: string;
  updatedAt: string;
  issues: FiqhIssue[];
}

export type AudioPlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export type VoiceSearchState = 'idle' | 'listening' | 'searching' | 'error';

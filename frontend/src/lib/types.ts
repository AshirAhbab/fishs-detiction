export interface SpeciesInfo {
  english: string;
  bengali: string;
  scientific: string;
  habitat: string;
  features: string[];
  key_features_summary?: string;
  thumbnail?: string;
}

export interface ModelComparisonItem {
  model: string;
  val_accuracy: number;
  rank: number;
  is_best: boolean;
  parameters?: string;
  description?: string;
  predicted_class?: string;
  confidence?: number;
  probabilities?: Record<string, number>;
  is_low_confidence?: boolean;
  rejection_notice?: string | null;
  species_info?: SpeciesInfo;
  error?: string;
}

export interface SingleModelResult {
  model: string;
  predicted_class: string;
  confidence: number;
  probabilities: Record<string, number>;
  val_accuracy: number;
  rank: number;
  is_best: boolean;
  is_low_confidence: boolean;
  rejection_notice?: string | null;
  species_info?: SpeciesInfo;
  error?: string;
}

export interface FinalPrediction {
  model: string;
  predicted_class: string;
  confidence: number;
  val_accuracy: number;
  is_best: boolean;
  is_low_confidence: boolean;
  rejection_notice?: string | null;
  species_info: SpeciesInfo;
}

export interface PredictAllResponse {
  final_prediction: FinalPrediction;
  model_results: SingleModelResult[];
  is_low_confidence: boolean;
  confidence_threshold: number;
  total_models_evaluated: number;
}

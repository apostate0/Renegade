#!/usr/bin/env python3
"""
Lightweight AI Detection Service
Inspired by Binoculars methodology but using statistical approaches
"""

import sys
import json
import re
import math
from collections import Counter
import warnings
warnings.filterwarnings("ignore")

class LightweightDetector:
    def __init__(self):
        """
        Initialize lightweight detector with statistical methods
        """
        # Common AI writing patterns
        self.ai_patterns = [
            r'\b(furthermore|moreover|additionally|consequently|therefore|however)\b',
            r'\b(it is important to note|it should be noted|in conclusion|to summarize)\b',
            r'\b(firstly|secondly|thirdly|finally)\b',
            r'\b(on the other hand|in contrast|similarly|likewise)\b',
            r'\b(as a result|due to this|for this reason|because of this)\b'
        ]
        
        # Common words for vocabulary analysis
        self.common_words = {
            'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
            'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
            'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
            'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their'
        }
    
    def calculate_perplexity_score(self, text):
        """
        Calculate perplexity-like score using word frequency analysis
        """
        words = re.findall(r'\b\w+\b', text.lower())
        if len(words) < 10:
            return 50.0
        
        # Calculate word frequency distribution
        word_freq = Counter(words)
        total_words = len(words)
        
        # Calculate entropy
        entropy = 0
        for freq in word_freq.values():
            prob = freq / total_words
            entropy -= prob * math.log2(prob)
        
        # Convert to perplexity-like score (higher = more human-like)
        perplexity_score = 2 ** entropy
        return min(max(perplexity_score * 2, 10), 100)
    
    def calculate_burstiness(self, text):
        """
        Calculate sentence length variation (burstiness)
        """
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if len(sentences) < 2:
            return 0.5
        
        lengths = [len(s.split()) for s in sentences]
        mean_length = sum(lengths) / len(lengths)
        
        if mean_length == 0:
            return 0.5
        
        variance = sum((l - mean_length) ** 2 for l in lengths) / len(lengths)
        std_dev = math.sqrt(variance)
        
        # Burstiness formula: (σ - μ) / (σ + μ)
        if std_dev + mean_length == 0:
            return 0.5
        
        burstiness = (std_dev - mean_length) / (std_dev + mean_length)
        return max(0, min(1, (burstiness + 1) / 2))
    
    def calculate_ai_patterns(self, text):
        """
        Calculate AI pattern density
        """
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if not sentences:
            return 0.3
        
        pattern_count = 0
        for pattern in self.ai_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            pattern_count += len(matches)
        
        return min(pattern_count / len(sentences), 1.0)
    
    def calculate_repetition_score(self, text):
        """
        Calculate repetition patterns
        """
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if len(sentences) < 2:
            return 0.3
        
        # Check for repeated phrases (3+ words)
        phrases = []
        for sentence in sentences:
            words = sentence.split()
            for i in range(len(words) - 2):
                phrase = ' '.join(words[i:i+3]).lower()
                phrases.append(phrase)
        
        if not phrases:
            return 0.3
        
        phrase_freq = Counter(phrases)
        repeated_phrases = sum(1 for freq in phrase_freq.values() if freq > 1)
        
        return min(repeated_phrases / len(phrases), 1.0)
    
    def calculate_vocabulary_safety(self, text):
        """
        Calculate vocabulary diversity
        """
        words = re.findall(r'\b\w+\b', text.lower())
        if not words:
            return 0.5
        
        common_word_count = sum(1 for word in words if word in self.common_words)
        common_ratio = common_word_count / len(words)
        
        return min(max(common_ratio, 0), 1)
    
    def calculate_context_depth(self, text):
        """
        Calculate contextual coherence
        """
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if len(sentences) < 2:
            return 0.5
        
        # Simple coherence check based on word overlap between sentences
        coherence_score = 0
        for i in range(len(sentences) - 1):
            words1 = set(re.findall(r'\b\w+\b', sentences[i].lower()))
            words2 = set(re.findall(r'\b\w+\b', sentences[i + 1].lower()))
            
            if words1 and words2:
                overlap = len(words1.intersection(words2))
                coherence_score += overlap / max(len(words1), len(words2))
        
        return min(coherence_score / (len(sentences) - 1), 1.0)
    
    def compute_score(self, text):
        """
        Compute comprehensive AI detection score
        """
        if len(text.strip()) < 50:
            return 0.3
        
        # Calculate individual metrics
        perplexity = self.calculate_perplexity_score(text)
        burstiness = self.calculate_burstiness(text)
        ai_patterns = self.calculate_ai_patterns(text)
        repetition = self.calculate_repetition_score(text)
        vocab_safety = self.calculate_vocabulary_safety(text)
        context_depth = self.calculate_context_depth(text)
        
        # More aggressive scoring to match professional detectors like GPTZero
        ai_score = 0
        
        # Base score for formal/structured text
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        avg_sentence_length = sum(len(s.split()) for s in sentences) / len(sentences) if sentences else 0
        
        # Formal text patterns (AI tends to be more formal)
        if avg_sentence_length > 15:  # Long, complex sentences
            ai_score += 0.3
        elif avg_sentence_length > 12:
            ai_score += 0.2
        
        # Lower perplexity = more predictable = more AI-like (more aggressive)
        if perplexity < 25:
            ai_score += 0.4
        elif perplexity < 40:
            ai_score += 0.25
        elif perplexity < 55:
            ai_score += 0.15
        
        # Lower burstiness = more uniform = more AI-like (more aggressive)
        if burstiness < 0.4:
            ai_score += 0.35
        elif burstiness < 0.6:
            ai_score += 0.20
        elif burstiness < 0.8:
            ai_score += 0.10
        
        # High AI patterns = more AI-like (increased weight)
        ai_score += ai_patterns * 0.4
        
        # High repetition = more AI-like (increased weight)
        ai_score += repetition * 0.25
        
        # High vocabulary safety = more AI-like (increased weight)
        ai_score += vocab_safety * 0.2
        
        # Low context depth = more AI-like
        ai_score += (1 - context_depth) * 0.15
        
        # Check for AI-typical perfect grammar and structure
        perfect_grammar_indicators = len(re.findall(r'\b(however|therefore|furthermore|moreover|additionally|consequently)\b', text, re.IGNORECASE))
        if perfect_grammar_indicators > 2:
            ai_score += 0.3
        elif perfect_grammar_indicators > 0:
            ai_score += 0.15
        
        return min(max(ai_score, 0), 1)
    
    def predict(self, text):
        """
        Predict if text is AI-generated
        """
        score = self.compute_score(text)
        
        if score >= 0.65:
            return "Most likely AI-Generated"
        elif score >= 0.45:
            return "Possibly AI-Generated"
        elif score >= 0.25:
            return "Unclear"
        else:
            return "Most likely Human-Written"

def main():
    """
    Main function for command line interface
    """
    if len(sys.argv) != 2:
        print("Usage: python lightweight_detector.py '<text_to_analyze>'")
        sys.exit(1)
    
    text = sys.argv[1]
    
    try:
        detector = LightweightDetector()
        score = detector.compute_score(text)
        prediction = detector.predict(text)
        
        # Calculate individual metrics for detailed display
        perplexity = detector.calculate_perplexity_score(text)
        burstiness = detector.calculate_burstiness(text)
        ai_patterns = detector.calculate_ai_patterns(text)
        repetition = detector.calculate_repetition_score(text)
        vocab_safety = detector.calculate_vocabulary_safety(text)
        context_depth = detector.calculate_context_depth(text)
        
        # Convert to percentage for consistency
        ai_probability = int(score * 100)
        
        result = {
            "ai_probability": ai_probability,
            "confidence": prediction,
            "binoculars_score": round(score, 4),
            "metrics": {
                "perplexity": round(perplexity, 1),
                "burstiness": round(burstiness, 2),
                "context_depth": round(context_depth, 2),
                "repetition": "Low" if repetition < 0.3 else "Moderate" if repetition < 0.6 else "High",
                "vocabulary_safety": "Low" if vocab_safety < 0.4 else "Moderate" if vocab_safety < 0.7 else "High",
                "ai_patterns": round(ai_patterns, 2)
            }
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        error_result = {
            "error": str(e),
            "ai_probability": 50,
            "confidence": "Error in analysis"
        }
        print(json.dumps(error_result))
        sys.exit(1)

if __name__ == "__main__":
    main()

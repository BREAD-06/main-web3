import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Volume2, RotateCcw, BarChart3, TrendingUp } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import { cn } from "@/lib/utils";

const sampleSentences = [
  "The quick brown fox jumps over the lazy dog.",
  "She sells seashells by the seashore.",
  "How much wood would a woodchuck chuck?",
  "Peter Piper picked a peck of pickled peppers.",
  "Betty Botter bought some butter, but she said the butter's bitter.",
];

// 🔥 Load sidebar stats dynamically
function loadStats() {
  const progress = JSON.parse(localStorage.getItem("plp_progress") || '{"correct":0,"wrong":0}');
  const focus = JSON.parse(localStorage.getItem("plp_focus") || "{}");

  const total = progress.correct + progress.wrong;
  const accuracy = total > 0 ? Math.round((progress.correct / total) * 100) : 0;

  // weakest 3 skills
  const suggestions = Object.keys(focus)
    .map((skill) => {
      const attempts = focus[skill].attempts || 0;
      const mistakes = focus[skill].mistakes?.length || 0;
      const acc = attempts > 0 ? 100 - Math.round((mistakes / attempts) * 100) : 100;
      return { skill, accuracy: acc };
    })
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  // adaptive tips
  // ✅ Dynamic tips based on weakest skills
  const focusArray = Object.keys(focus).map((skill) => {
    const { attempts = 0, correct = 0 } = focus[skill];
    const acc = attempts > 0 ? Math.round((correct / attempts) * 100) : 100;
    return { skill, accuracy: acc };
  }).sort((a, b) => a.accuracy - b.accuracy);

  const tips: string[] = [];
  focusArray.slice(0, 2).forEach((f) => {
    if (f.skill === "Silent Letters") tips.push("Watch out for silent letters like 'k' in 'knight'.");
    if (f.skill === "Phonetics") tips.push("Practice tricky sounds like /th/ and /ch/.");
    if (f.skill === "Word Endings") tips.push("Review endings like -tion and -sion.");
    if (f.skill === "General") tips.push("Read slowly and break words into syllables.");
  });

  if (tips.length === 0) tips.push("Great job! Keep practicing to improve even more.");

  return { accuracy, suggestions, tips };
}

const Learning = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isDyslexiaFriendly = searchParams.get("dyslexia") === "true";

  const [currentSentence, setCurrentSentence] = useState(sampleSentences[0]);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [results, setResults] = useState<Array<{ word: string; correct: boolean; suggestion?: string }>>([]);
  const [score, setScore] = useState(0);

  // Sidebar state
  const [sidebar, setSidebar] = useState(loadStats());
  useEffect(() => {
    const handleStorage = () => setSidebar(loadStats());
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const playTTS = () => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(currentSentence);
      utterance.rate = isDyslexiaFriendly ? 0.8 : 1.0;
      speechSynthesis.speak(utterance);
    }
  };

  const playWord = (word: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.rate = isDyslexiaFriendly ? 0.8 : 1.0;
      speechSynthesis.speak(utterance);
    }
  };

  const refreshSentence = () => {
    const randomIndex = Math.floor(Math.random() * sampleSentences.length);
    setCurrentSentence(sampleSentences[randomIndex]);
    setTranscript("");
    setResults([]);
    setScore(0);
  };

  const startRecording = () => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);

      recognition.onresult = (event: any) => {
        const result = event.results[0][0].transcript;
        setTranscript(result);
        checkSpelling(result);
      };

      recognition.start();
    }
  };

  const checkSpelling = (spokenText: string) => {
    const originalWords = currentSentence.toLowerCase().replace(/[.,!?]/g, "").split(" ");
    const spokenWords = spokenText.toLowerCase().replace(/[.,!?]/g, "").split(" ");

    const wordResults = originalWords.map((originalWord, index) => {
      const spokenWord = spokenWords[index] || "";
      const correct = originalWord === spokenWord;

      return {
        word: originalWord,
        correct,
        suggestion: !correct ? originalWord : undefined,
      };
    });

    setResults(wordResults);
    const correctCount = wordResults.filter((r) => r.correct).length;
    const wrongWords = wordResults.filter((r) => !r.correct).map((r) => r.word);
    const newScore = Math.round((correctCount / originalWords.length) * 100);
    setScore(newScore);

    // 🔥 Update progress
    const progress = JSON.parse(localStorage.getItem("plp_progress") || '{"correct":0,"wrong":0}');
    progress.correct += correctCount;
    progress.wrong += wrongWords.length;
    localStorage.setItem("plp_progress", JSON.stringify(progress));

    // 🔥 Update focus areas
    const focus = JSON.parse(localStorage.getItem("plp_focus") || "{}");
    wrongWords.forEach((word) => {
      let skill = "General";
      if (/kn|mb|bt/.test(word)) skill = "Silent Letters";
      else if (/th|ch/.test(word)) skill = "Phonetics";
      else if (/tion|sion/.test(word)) skill = "Word Endings";

      if (!focus[skill]) focus[skill] = { attempts: 0, mistakes: [] };
      focus[skill].attempts += 1;
      focus[skill].mistakes.push(word);
    });
    localStorage.setItem("plp_focus", JSON.stringify(focus));

    // 🔥 Refresh sidebar
    setSidebar(loadStats());
  };

  return (
    <div className="min-h-screen p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Practice Area */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass-card border-0 animate-fade-in-up">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold">Spelling Practice</CardTitle>
                  {isDyslexiaFriendly && (
                    <Badge className="bg-gradient-secondary text-secondary-foreground">
                      Dyslexia-Friendly Mode
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Sentence */}
                <div className="gradient-surface p-6 rounded-xl">
                  <p
                    className={cn(
                      "text-xl font-semibold leading-relaxed",
                      isDyslexiaFriendly && "font-dyslexic text-2xl"
                    )}
                  >
                    {currentSentence}
                  </p>
                  <div className="flex gap-3 mt-4">
                    <Button variant="ghost" size="sm" onClick={playTTS}>
                      <Volume2 className="w-4 h-4 mr-2" /> Listen
                    </Button>
                    <Button variant="outline" size="sm" onClick={refreshSentence}>
                      <RotateCcw className="w-4 h-4 mr-2" /> New Sentence
                    </Button>
                  </div>
                </div>

                {/* Recorder */}
                <div className="text-center space-y-4">
                  <p className="text-muted-foreground">Tap the mic and read the sentence aloud.</p>
                  <Button
                    onClick={startRecording}
                    disabled={isRecording}
                    className={cn(
                      "w-20 h-20 rounded-full p-0 transition-all duration-300",
                      isRecording
                        ? "bg-gradient-accent animate-glow-pulse"
                        : "bg-gradient-primary hover:opacity-90"
                    )}
                  >
                    {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                  </Button>
                  {isRecording && <p className="text-accent font-medium">Listening...</p>}
                </div>

                {/* Results */}
                {transcript && (
                  <div className="space-y-4">
                    <div className="glass-surface p-4 rounded-lg">
                      <h3 className="font-semibold mb-2">What you said:</h3>
                      <p className="text-muted-foreground">{transcript}</p>
                    </div>

                    {results.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold">Word Analysis:</h3>
                        <div className="flex flex-wrap gap-2">
                          {results.map((result, i) => (
                            <span
                              key={i}
                              onClick={() => !result.correct && playWord(result.word)} // ✅ click to hear wrong word
                              className={cn(
                                "px-3 py-1 rounded-lg font-medium cursor-pointer transition-all",
                                result.correct
                                  ? "bg-success/20 text-success"
                                  : "bg-danger/20 text-danger hover:bg-danger/30"
                              )}
                              title={!result.correct ? "Click to hear correct pronunciation" : ""}
                            >
                              {result.word}
                              {result.suggestion && (
                                <span className="text-xs block">→ {result.suggestion}</span>
                              )}
                            </span>
                          ))}
                        </div>

                        <div className="flex justify-between items-center mt-4">
                          <div>
                            <div className="text-2xl font-bold text-primary">{score}%</div>
                            <div className="text-xs text-muted-foreground">Score</div>
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={refreshSentence} className="bg-gradient-primary">
                              Try Again
                            </Button>
                            <Button onClick={() => navigate("/progress")} variant="outline">
                              <BarChart3 className="w-4 h-4 mr-2" /> View Progress
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 🔥 Dynamic Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Quick Tips</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-foreground-muted">
                  {sidebar.tips.map((tip, i) => <li key={i}>• {tip}</li>)}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Recent Accuracy</CardTitle></CardHeader>
              <CardContent className="text-center">
                <div className="relative w-32 h-32 mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-primary rounded-full opacity-20"></div>
                  <div className="absolute inset-2 glass-surface rounded-full flex items-center justify-center">
                    <div>
                      <div className="text-2xl font-bold text-primary">{sidebar.accuracy}%</div>
                      <div className="text-xs text-muted-foreground">Accuracy</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Next Suggestions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {sidebar.suggestions.length > 0 ? (
                  sidebar.suggestions.map((s, i) => (
                    <div key={i} className="p-3 glass-surface rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{s.skill}</span>
                        <TrendingUp className="w-4 h-4 text-accent" />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-sm">No suggestions yet — keep practicing!</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Navigation />
    </div>
  );
};

export default Learning;

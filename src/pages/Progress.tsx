import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Download, TrendingUp, Target, BookOpen, Award } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

// 🔥 Load progress (overall stats)
const PROGRESS_KEY = "plp_progress";
function loadProgress() {
  return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{"correct":0,"wrong":0}');
}

// 🔥 Load skills data for charts
function loadSkillsData() {
  const focus = JSON.parse(localStorage.getItem("plp_focus") || "{}");
  const colors = ["#7dd3fc", "#c084fc", "#34d399", "#fb7185", "#ffd166"];

  return Object.keys(focus).map((skill, i) => {
    const attempts = focus[skill].attempts || 0;
    // ✅ use *unique mistakes per attempt* instead of raw list length
    const mistakes = new Set(focus[skill].mistakes || []);
    const accuracy = attempts > 0 ? Math.round(((attempts - mistakes.size) / attempts) * 100) : 100;

    return {
      skill,
      accuracy,
      attempts,
      color: colors[i % colors.length],
    };
  });
}


// 🔥 Load focus areas for table
function loadFocusAreas() {
  const raw = localStorage.getItem("plp_focus");
  if (!raw) return [];
  const data = JSON.parse(raw);

  return Object.keys(data).map((skill) => {
    const attempts = data[skill].attempts || 0;
    const mistakes = data[skill].mistakes || [];
    const accuracy = attempts > 0 ? Math.max(0, 100 - Math.round((mistakes.length / attempts) * 100)) : 100;

    return {
      skill,
      accuracy,
      attempts,
      recommendation: mistakes.length
        ? `Review mistakes: ${[...new Set(mistakes)].slice(0, 3).join(", ")}`
        : "Keep practicing!",
    };
  });
}

// 🔥 Mock trends (for now still static)
const trendsData = [
  { date: "2024-09-12", accuracy: 65 },
  { date: "2024-09-13", accuracy: 72 },
  { date: "2024-09-14", accuracy: 69 },
  { date: "2024-09-15", accuracy: 78 },
  { date: "2024-09-16", accuracy: 82 },
  { date: "2024-09-17", accuracy: 85 },
  { date: "2024-09-18", accuracy: 88 },
  { date: "2024-09-19", accuracy: 91 },
];

const Progress = () => {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(loadProgress());
  const [skillsData, setSkillsData] = useState(loadSkillsData());
  const [focusAreas, setFocusAreas] = useState(loadFocusAreas());
  const [overallAccuracy, setOverallAccuracy] = useState(0);

  useEffect(() => {
    const total = progress.correct + progress.wrong;
    const accuracy = total > 0 ? Math.round((progress.correct / total) * 100) : 0;
    setOverallAccuracy(accuracy);

    const handleStorage = () => {
      setProgress(loadProgress());
      setSkillsData(loadSkillsData());
      setFocusAreas(loadFocusAreas());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [progress.correct, progress.wrong]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card p-3 border-0 shadow-medium">
          <p className="text-foreground font-medium">{label}</p>
          {payload.map((entry: any, index: number) => {
            const name = entry.name || entry.dataKey || "Value";
            const isAccuracy =
              typeof name === "string" &&
              (name.toLowerCase().includes("accuracy") || name === "accuracy");
            return (
              <p key={index} className="text-foreground-muted text-sm">
                {name}: {entry.value}
                {isAccuracy ? "%" : ""}
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-fade-in-down">
          <h1 className="text-3xl font-bold text-foreground mb-2">Your Learning Insights</h1>
          <p className="text-lg text-foreground-muted">
            Strengths, weaknesses and progress — colourful, animated and easy to read.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* 🔥 Live Practice Stats */}
          <Card className="lg:col-span-12 glass-card border-0 animate-fade-in-up stagger-0">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Your Practice Stats</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-around text-center">
              <div>
                <div className="text-2xl font-bold text-success">{progress.correct}</div>
                <p className="text-muted-foreground">Correct Words</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-danger">{progress.wrong}</div>
                <p className="text-muted-foreground">Wrong Words</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary">{overallAccuracy}%</div>
                <p className="text-muted-foreground">Accuracy</p>
              </div>
            </CardContent>
          </Card>

          {/* Accuracy by Skill */}
          <Card className="lg:col-span-7 glass-card border-0 animate-fade-in-up stagger-1">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground flex items-center">
                <Target className="w-5 h-5 mr-2 text-primary" />
                Accuracy by Skill
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={skillsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                  <XAxis
                    dataKey="skill"
                    tick={{ fill: "hsl(var(--foreground-muted))", fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis tick={{ fill: "hsl(var(--foreground-muted))" }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="accuracy"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                    className="animate-fade-in-up"
                    name="Accuracy"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Practice Distribution */}
          <Card className="lg:col-span-5 glass-card border-0 animate-fade-in-up stagger-2">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground flex items-center">
                <BookOpen className="w-5 h-5 mr-2 text-secondary" />
                Practice Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={skillsData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    dataKey="attempts"
                    nameKey="skill"
                    className="animate-scale-in"
                  >
                    {skillsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {skillsData.map((skill, index) => (
                  <div key={skill.skill} className="flex items-center text-sm">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: skill.color }}
                    />
                    <span className="text-foreground-muted">{skill.skill}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Overall Mastery */}
          <Card className="lg:col-span-5 glass-card border-0 animate-fade-in-up stagger-3">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground flex items-center">
                <Award className="w-5 h-5 mr-2 text-accent" />
                Overall Mastery
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <div className="relative w-40 h-40 mx-auto mb-6">
                <div
                  className="absolute inset-0 rounded-full bg-gradient-primary opacity-20"
                  style={{
                    background: `conic-gradient(hsl(var(--primary)) ${overallAccuracy * 3.6}deg, hsl(var(--muted)) 0deg)`,
                  }}
                />
                <div className="absolute inset-4 glass-surface rounded-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">{overallAccuracy}%</div>
                    <div className="text-sm text-muted-foreground">Accuracy</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Learning Progress Trend (still mock) */}
          <Card className="lg:col-span-7 glass-card border-0 animate-fade-in-up stagger-4">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-success" />
                Learning Progress Over Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={trendsData}>
                  <defs>
                    <linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "hsl(var(--foreground-muted))", fontSize: 12 }}
                    tickFormatter={(value) => new Date(value).toLocaleDateString()}
                  />
                  <YAxis tick={{ fill: "hsl(var(--foreground-muted))" }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    stroke="hsl(var(--primary))"
                    strokeWidth={3}
                    fill="url(#gradient-area)"
                    className="animate-fade-in-left"
                    name="Accuracy"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Focus Areas Table */}
          <Card className="lg:col-span-12 glass-card border-0 animate-fade-in-up stagger-5">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Top Focus Areas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-muted">
                      <th className="text-left py-3 text-foreground font-semibold">Skill</th>
                      <th className="text-left py-3 text-foreground font-semibold">Accuracy</th>
                      <th className="text-left py-3 text-foreground font-semibold">Attempts</th>
                      <th className="text-left py-3 text-foreground font-semibold">Recommendation</th>
                      <th className="text-left py-3 text-foreground font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {focusAreas.map((area, index) => (
                      <tr
                        key={area.skill}
                        className={cn(
                          "border-b border-muted/30 hover:bg-surface/20 transition-colors",
                          `animate-fade-in-up stagger-${index + 1}`
                        )}
                      >
                        <td className="py-4 text-foreground font-medium">{area.skill}</td>
                        <td className="py-4">
                          <Badge
                            variant={area.accuracy >= 85 ? "default" : "secondary"}
                            className={
                              area.accuracy >= 85
                                ? "bg-success/20 text-success"
                                : "bg-danger/20 text-danger"
                            }
                          >
                            {area.accuracy}%
                          </Badge>
                        </td>
                        <td className="py-4 text-foreground-muted">{area.attempts}</td>
                        <td className="py-4 text-foreground-muted text-sm">{area.recommendation}</td>
                        <td className="py-4">
                          <Button
                            size="sm"
                            className="bg-gradient-primary hover:opacity-90"
                            onClick={() => navigate(`/learning?focus=${encodeURIComponent(area.skill)}`)}
                          >
                            Practice
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {focusAreas.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-muted-foreground">
                          No focus areas yet — keep practicing!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Navigation />
    </div>
  );
};

export default Progress;

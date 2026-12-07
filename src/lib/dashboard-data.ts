/**
 * SAMPLE DATA for the dashboard UI. Replace with gateway-api calls
 * (e.g. GET /learner/dashboard) once the courses/progress services exist.
 */

export const kpis = [
  { key: "courses", label: "Active courses", value: 3, suffix: "", delta: "+1 this month", spark: [1, 1, 2, 2, 2, 3, 3] },
  { key: "hours", label: "Hours learned", value: 46, suffix: "h", delta: "+6.5h this week", spark: [4, 6, 5, 8, 7, 9, 7] },
  { key: "labs", label: "Labs completed", value: 18, suffix: "", delta: "+4 this week", spark: [8, 10, 11, 13, 14, 16, 18] },
  { key: "streak", label: "Day streak", value: 12, suffix: "", delta: "Best: 15 days", spark: [6, 7, 8, 9, 10, 11, 12] },
];

export const continueLearning = [
  {
    slug: "cloud-computing-architect",
    title: "Cloud Computing Architect",
    category: "Cloud",
    progress: 64,
    module: "Module 3 · Infrastructure as Code",
    next: "Terraform modules & remote state",
    left: "38 min left",
  },
  {
    slug: "devops-kubernetes-masterclass",
    title: "DevOps & Kubernetes Masterclass",
    category: "DevOps",
    progress: 41,
    module: "Module 2 · Kubernetes Core",
    next: "Deployments, ReplicaSets & rollouts",
    left: "52 min left",
  },
  {
    slug: "ai-machine-learning-engineering",
    title: "AI & Machine Learning Engineering",
    category: "AI & ML",
    progress: 18,
    module: "Module 1 · Classical ML",
    next: "Feature engineering with pandas",
    left: "1h 10m left",
  },
];

export const weeklyHours = [
  { d: "Mon", h: 1.5 },
  { d: "Tue", h: 2.2 },
  { d: "Wed", h: 0.8 },
  { d: "Thu", h: 2.8 },
  { d: "Fri", h: 1.9 },
  { d: "Sat", h: 3.4 },
  { d: "Sun", h: 1.2 },
];

export const upcoming = [
  { title: "Kubernetes in Production", course: "DevOps & Kubernetes", when: "Today", time: "7:00 PM", mentor: "Vikram Malhotra", live: true },
  { title: "Designing for High Availability", course: "Cloud Computing Architect", when: "Tomorrow", time: "6:30 PM", mentor: "Siddharth Rao" },
  { title: "Office hours: Capstone Q&A", course: "Cloud Computing Architect", when: "Fri", time: "5:00 PM", mentor: "Siddharth Rao" },
];

export const skills = [
  { l: "Cloud architecture", v: 72 },
  { l: "Kubernetes", v: 55 },
  { l: "Infrastructure as Code", v: 64 },
  { l: "Python for ML", v: 30 },
  { l: "CI/CD & GitOps", v: 48 },
];

export const assessments = [
  { title: "Cloud Fundamentals quiz", score: 92, date: "2 days ago", status: "passed" as const },
  { title: "Docker practical", score: 84, date: "5 days ago", status: "passed" as const },
  { title: "IaC Module test", score: null, date: "Due in 3 days", status: "due" as const },
];

export const achievements = [
  { name: "First lab", earned: true },
  { name: "7-day streak", earned: true },
  { name: "Quiz ace", earned: true },
  { name: "Capstone ready", earned: false },
  { name: "Mentor's pick", earned: false },
];

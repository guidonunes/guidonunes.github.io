import type { ProjectKey } from "./content";

export type Technology = {
  id: string;
  name: string;
  icon: string;
  description?: string;
  projects: readonly [ProjectKey, ...ProjectKey[]];
};

// Project keys refer to content/projects.json and the repositories it cites.
// The assets directory records the upstream sources for the local marks.
export const backendTechnologies: readonly Technology[] = [
  { id: "java", name: "Java", icon: "java", projects: ["aguia", "dca"] },
  { id: "spring_boot", name: "Spring Boot", icon: "spring", projects: ["aguia", "dca"] },
  { id: "kotlin", name: "Kotlin", icon: "kotlin", projects: ["aguia"] },
  { id: "dotnet", name: "C# / .NET", icon: "dotnet", projects: ["carbon"] },
  { id: "ruby_on_rails", name: "Ruby on Rails", icon: "rails", projects: ["p1grid"] },
  {
    id: "postgresql",
    name: "PostgreSQL",
    icon: "postgresql",
    description: "Persists P1Grid application data and supports prediction and ranking workflows in the Rails backend.",
    projects: ["p1grid"],
  },
  {
    id: "docker",
    name: "Docker",
    icon: "docker",
    description: "Runs the AguiaX API locally with Docker Compose and packages CarbonHunter for delivery through staging and production.",
    projects: ["aguia", "carbon"],
  },
];

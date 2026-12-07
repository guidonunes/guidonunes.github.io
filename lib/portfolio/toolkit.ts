import type { ProjectKey } from "./content";

export type Technology = {
  id: string;
  name: string;
  icon: string;
  emphasis?: "specialization";
  projects: readonly [ProjectKey, ...ProjectKey[]];
};

// Project keys refer to content/projects.json and the repositories it cites.
// The assets directory records the upstream sources for the local marks.
export const backendTechnologies: readonly Technology[] = [
  { id: "java", name: "Java", icon: "java", emphasis: "specialization", projects: ["aguia", "dca"] },
  { id: "spring_boot", name: "Spring Boot", icon: "spring", emphasis: "specialization", projects: ["aguia", "dca"] },
  { id: "kotlin", name: "Kotlin", icon: "kotlin", projects: ["aguia"] },
  { id: "dotnet", name: "C# / .NET", icon: "dotnet", projects: ["carbon"] },
  { id: "ruby_on_rails", name: "Ruby on Rails", icon: "rails", projects: ["p1grid"] },
];

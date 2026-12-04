import type { ProjectKey } from "./content";

export type ToolkitDomainId = "backend" | "data" | "delivery" | "testing" | "client";

export type Technology = {
  name: string;
  icon?: string;
  emphasis?: "specialization";
  projects?: readonly [ProjectKey, ...ProjectKey[]];
};

export type ToolkitDomain = {
  id: ToolkitDomainId;
  title: string;
  technologies: readonly Technology[];
};

// Project keys refer to content/projects.json and the repositories it cites.
// The assets directory records the upstream sources for the local marks.
export const toolkitDomains = [
  {
    id: "backend",
    title: "Backend Engineering",
    technologies: [
      { name: "Java", icon: "java", emphasis: "specialization", projects: ["aguia", "dca"] },
      { name: "Spring Boot", icon: "spring", emphasis: "specialization", projects: ["aguia", "dca"] },
      { name: "Kotlin", icon: "kotlin", projects: ["aguia"] },
      { name: "C# / .NET", icon: "dotnet", projects: ["carbon"] },
      { name: "Ruby on Rails", icon: "rails", projects: ["p1grid"] },
    ],
  },
  {
    id: "data",
    title: "Data & Persistence",
    technologies: [
      { name: "PostgreSQL", icon: "postgresql", projects: ["p1grid"] },
      { name: "MySQL", icon: "mysql", projects: ["aguia", "dca"] },
      { name: "MongoDB", icon: "mongodb", projects: ["carbon", "aguia"] },
      { name: "Oracle Database", projects: ["carbon"] },
      { name: "Hibernate / JPA", icon: "hibernate", projects: ["aguia", "dca"] },
      { name: "Flyway", icon: "flyway", projects: ["aguia"] },
    ],
  },
  {
    id: "delivery",
    title: "DevOps & Delivery",
    technologies: [
      { name: "Docker", icon: "docker", projects: ["carbon", "aguia", "dca"] },
      { name: "Docker Compose", icon: "docker", projects: ["aguia", "carbon", "dca"] },
      { name: "GitHub Actions", icon: "github-actions", projects: ["carbon"] },
      { name: "Linux", icon: "linux", projects: ["carbon"] },
      { name: "AWS", icon: "aws", projects: ["carbon"] },
    ],
  },
  {
    id: "testing",
    title: "Testing & Quality",
    technologies: [
      { name: "JUnit", icon: "junit", projects: ["aguia", "dca"] },
      { name: "xUnit", icon: "xunit", projects: ["carbon"] },
      { name: "Testcontainers", icon: "testcontainers", projects: ["carbon"] },
    ],
  },
  {
    id: "client",
    title: "Client Applications",
    technologies: [
      { name: "Jetpack Compose", icon: "jetpack-compose", projects: ["aguia"] },
      { name: "React", icon: "react", projects: ["dca"] },
      { name: "Next.js", icon: "nextjs", projects: ["dca"] },
      { name: "TypeScript", icon: "typescript", projects: ["dca"] },
    ],
  },
] as const satisfies readonly ToolkitDomain[];

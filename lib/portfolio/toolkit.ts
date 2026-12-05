import type { ProjectKey } from "./content";

export type ToolkitDomainId = "backend" | "data" | "delivery" | "testing" | "client";

export type Technology = {
  id: string;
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
      { id: "java", name: "Java", icon: "java", emphasis: "specialization", projects: ["aguia", "dca"] },
      { id: "spring_boot", name: "Spring Boot", icon: "spring", emphasis: "specialization", projects: ["aguia", "dca"] },
      { id: "kotlin", name: "Kotlin", icon: "kotlin", projects: ["aguia"] },
      { id: "dotnet", name: "C# / .NET", icon: "dotnet", projects: ["carbon"] },
      { id: "ruby_on_rails", name: "Ruby on Rails", icon: "rails", projects: ["p1grid"] },
    ],
  },
  {
    id: "data",
    title: "Data & Persistence",
    technologies: [
      { id: "postgresql", name: "PostgreSQL", icon: "postgresql", projects: ["p1grid"] },
      { id: "mysql", name: "MySQL", icon: "mysql", projects: ["aguia", "dca"] },
      { id: "mongodb", name: "MongoDB", icon: "mongodb", projects: ["carbon", "aguia"] },
      { id: "oracle_database", name: "Oracle Database", projects: ["carbon"] },
      { id: "hibernate_jpa", name: "Hibernate / JPA", icon: "hibernate", projects: ["aguia", "dca"] },
      { id: "flyway", name: "Flyway", icon: "flyway", projects: ["aguia"] },
    ],
  },
  {
    id: "delivery",
    title: "DevOps & Delivery",
    technologies: [
      { id: "docker", name: "Docker", icon: "docker", projects: ["carbon", "aguia", "dca"] },
      { id: "docker_compose", name: "Docker Compose", icon: "docker", projects: ["aguia", "carbon", "dca"] },
      { id: "github_actions", name: "GitHub Actions", icon: "github-actions", projects: ["carbon"] },
      { id: "linux", name: "Linux", icon: "linux", projects: ["carbon"] },
      { id: "aws", name: "AWS", icon: "aws", projects: ["carbon"] },
    ],
  },
  {
    id: "testing",
    title: "Testing & Quality",
    technologies: [
      { id: "junit", name: "JUnit", icon: "junit", projects: ["aguia", "dca"] },
      { id: "xunit", name: "xUnit", icon: "xunit", projects: ["carbon"] },
      { id: "testcontainers", name: "Testcontainers", icon: "testcontainers", projects: ["carbon"] },
    ],
  },
  {
    id: "client",
    title: "Client Applications",
    technologies: [
      { id: "jetpack_compose", name: "Jetpack Compose", icon: "jetpack-compose", projects: ["aguia"] },
      { id: "react", name: "React", icon: "react", projects: ["dca"] },
      { id: "next_js", name: "Next.js", icon: "nextjs", projects: ["dca"] },
      { id: "typescript", name: "TypeScript", icon: "typescript", projects: ["dca"] },
    ],
  },
] as const satisfies readonly ToolkitDomain[];

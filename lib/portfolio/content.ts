import data from "@/content/projects.json";
import portuguese from "@/content/pt.json";

export type Locale = "en" | "pt";
export const projectKeys = ["p1grid", "carbon", "aguia", "dca"] as const;
export type ProjectKey = (typeof projectKeys)[number];
export const projects = data;
export const siteOrigin = "https://guidonunes.github.io";
export const contactLinks = {
  email: "mailto:guilherme.augd@gmail.com",
  github: "https://github.com/guidonunes",
  linkedin: "https://www.linkedin.com/in/guilhermednunes/",
} as const;
export const homePath = (lang: Locale) => (lang === "pt" ? "/pt/" : "/");
export const projectPath = (lang: Locale, key: ProjectKey) =>
  `${homePath(lang)}projects/${key}/`;
// Reuse the résumé that is already public. New PDFs require publication approval.
export const resumePath = (lang: Locale) => (lang ? "/resume.pdf" : "/resume.pdf");
export const translate = (lang: Locale, value: string) =>
  lang === "pt"
    ? ((portuguese as Record<string, string>)[value] ?? value)
    : value;
export function isProjectKey(key: string): key is ProjectKey {
  return projectKeys.includes(key as ProjectKey);
}

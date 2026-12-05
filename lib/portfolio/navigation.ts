import { homePath, type Locale } from "./content";

export const homeNavigation = [
  { id: "work", label: { en: "Work", pt: "Projetos" }, context: "project" },
  { id: "about", label: { en: "About", pt: "Sobre" } },
  { id: "toolkit", label: { en: "Stack", pt: "Stack" } },
  { id: "education", label: { en: "Education", pt: "Formação" } },
  { id: "contact", label: { en: "Contact", pt: "Contato" } },
] as const satisfies readonly {
  id: string;
  label: Record<Locale, string>;
  context?: "project";
}[];

export type HomeSection = (typeof homeNavigation)[number]["id"];

export const homeSectionPath = (lang: Locale, id: HomeSection) =>
  `${homePath(lang)}#${id}`;

export const projectSection = homeNavigation.find((item) => "context" in item)?.id;

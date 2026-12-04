export type EducationDate = {
  year: number;
  month?: number;
};

type EducationCategory = "technical" | "professional" | "international";

export type EducationEntry = {
  id: string;
  institution: string;
  displayInstitution?: string;
  programme: string;
  qualification?: string;
  status: "in-progress" | "completion-unconfirmed" | "completed" | "recorded";
  startDate?: EducationDate;
  completionDate?: EducationDate;
  expectedCompletionDate?: EducationDate;
  recordedDate?: EducationDate;
  location?: string;
  logo?: { src: string; width: number; height: number };
  topics?: string;
  additionalCourses?: readonly { programme: string; date: EducationDate; topics?: string }[];
  credentialUrl?: string;
};

// Personal dates and courses come from the public résumé and the supplied education brief.
export const education: Record<EducationCategory, readonly EducationEntry[]> = {
  technical: [
    {
      id: "le-wagon",
      institution: "Le Wagon",
      programme: "Full Stack Web Development Bootcamp",
      qualification: "Intensive coding bootcamp",
      status: "completed",
      startDate: { year: 2024, month: 4 },
      completionDate: { year: 2024, month: 6 },
      location: "São Paulo",
      logo: { src: "/assets/education/le-wagon.svg", width: 500, height: 500 },
    },
    {
      id: "fiap",
      institution: "FIAP",
      programme: "Systems Analysis and Development",
      qualification: "Undergraduate degree",
      status: "completed",
      startDate: { year: 2025, month: 2 },
      expectedCompletionDate: { year: 2026, month: 11 },
      logo: { src: "/assets/education/fiap.svg", width: 228, height: 62 },
    },
    {
      id: "usp-esalq",
      institution: "USP/Esalq",
      programme: "MBA in Software Engineering",
      status: "in-progress",
      startDate: { year: 2026, month: 10 },
      expectedCompletionDate: { year: 2028, month: 7 },
      logo: { src: "/assets/education/usp-esalq.svg", width: 150, height: 62 },
    },
  ],
  professional: [
    {
      id: "codecademy",
      institution: "Codecademy",
      programme: "Create REST APIs with Spring and Java",
      status: "recorded",
      recordedDate: { year: 2025, month: 8 },
      // https://www.codecademy.com/learn/paths/create-rest-apis-with-spring-and-java
      topics: "HTTP request handling, Spring controllers, and data persistence.",
      additionalCourses: [
        {
          programme: "Learn JavaScript Unit Testing",
          date: { year: 2024, month: 12 },
          // https://www.codecademy.com/learn/learn-javascript-unit-testing
          topics: "Test-driven development and unit testing with Mocha.",
        },
      ],
    },
    {
      id: "helsinki",
      institution: "University of Helsinki",
      programme: "Java Programming I and II",
      status: "recorded",
      startDate: { year: 2025, month: 2 },
      recordedDate: { year: 2025, month: 3 },
      // https://java-programming.mooc.fi/
      topics: "Programming fundamentals, algorithms, and object-oriented design.",
    },
    {
      id: "fiap-java",
      institution: "FIAP",
      programme: "Java Fundamentals",
      status: "recorded",
      recordedDate: { year: 2025, month: 3 },
    },
  ],
  international: [
    {
      id: "bayswater",
      institution: "Bayswater London",
      displayInstitution: "Bayswater",
      programme: "Applied Data Science",
      status: "recorded",
      location: "London, UK",
      recordedDate: { year: 2026 },
    },
    {
      id: "kaplan",
      institution: "Kaplan International Languages",
      displayInstitution: "Kaplan",
      programme: "English Language Studies",
      status: "recorded",
      location: "Liverpool, UK",
    },
    {
      id: "did",
      institution: "did deutsch-institut",
      programme: "German Language Studies",
      status: "recorded",
      location: "Munich, Germany",
    },
  ],
};

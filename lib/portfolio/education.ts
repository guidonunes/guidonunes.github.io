export type EducationDate = {
  year: number;
  month?: number;
};

export type EducationEntry = {
  id: string;
  institution: string;
  programme: string;
  qualification?: string;
  status: "in-progress" | "completion-unconfirmed" | "completed";
  startDate?: EducationDate;
  completionDate?: EducationDate;
  expectedCompletionDate?: EducationDate;
  location?: string;
  logo?: { src: string; width: number; height: number };
};

type InternationalEducationEntry = {
  id: string;
  country: string;
  city: string;
  programme: string;
  institution: string;
};

// Personal dates and courses come from the public résumé and the supplied education brief.
export const education: {
  technical: readonly EducationEntry[];
  international: readonly InternationalEducationEntry[];
} = {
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
      completionDate: { year: 2026 },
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
  international: [
    {
      id: "bayswater",
      country: "United Kingdom",
      city: "London",
      programme: "Applied Data Science",
      institution: "Bayswater",
    },
    {
      id: "kaplan",
      country: "United Kingdom",
      city: "Liverpool",
      programme: "English Language Studies",
      institution: "Kaplan International Languages",
    },
    {
      id: "did",
      country: "Germany",
      city: "Munich",
      programme: "German Language Studies",
      institution: "DiD - Deutsch Institut München",
    },
  ],
};

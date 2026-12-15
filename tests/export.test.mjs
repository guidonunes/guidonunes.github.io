import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { JSDOM } from "jsdom";
import { backendTechnologies } from "../lib/portfolio/toolkit.ts";
const output = resolve("out");
const productionOrigin = "https://guidonunes.com";
const keys = ["p1grid", "carbon", "aguia", "dca"];
const paths = [
  "/",
  "/pt/",
  ...keys.flatMap((key) => [`/projects/${key}/`, `/pt/projects/${key}/`]),
];
const documents = new Map(
  paths.map((path) => [
    path,
    new JSDOM(readFileSync(join(output, path, "index.html"), "utf8")).window
      .document,
  ]),
);

function alternateUrls(document) {
  return new Map([...document.querySelectorAll('link[rel="alternate"][hreflang]')]
    .map((link) => [link.hreflang, link.href]));
}

function assertFavicon(document) {
  const icons = [...document.head.querySelectorAll('link[rel="icon"]')];
  assert.deepEqual(
    icons.map((icon) => [icon.getAttribute("href"), icon.type, icon.getAttribute("sizes")]),
    [
      ["/gn-favicon-16.svg", "image/svg+xml", "16x16"],
      ["/gn-favicon-32.svg", "image/svg+xml", "32x32"],
    ],
  );
}

for (const [path, document] of documents)
  test(`static export ${path}`, () => {
    const pt = path.startsWith("/pt/");
    const productionUrl = productionOrigin + path;
    assert.equal(document.documentElement.lang, pt ? "pt-BR" : "en");
    assert.equal(document.querySelector('meta[name="theme-color"]').content, "#090a0e");
    assert.equal(document.querySelector('meta[name="referrer"]').content, "strict-origin-when-cross-origin");
    assert.equal(document.querySelector('script[src*="googletagmanager.com"], link[href*="googletagmanager.com"]'), null);
    assert.equal(document.querySelector(".analytics-preferences"), null);
    assert.equal(document.querySelector('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]'), null);
    assert.equal(document.querySelector(".theme-toggle"), null);
    assert.equal(document.querySelectorAll("h1").length, 1);
    assert.equal(
      document.querySelector("link[rel=canonical]").href,
      productionUrl,
    );
    assert.equal(
      document.querySelector('meta[property="og:url"]').content,
      productionUrl,
    );
    assert.equal(document.querySelector('meta[property="og:locale"]').content, pt ? "pt_BR" : "en_US");
    const englishPath = pt ? path.replace("/pt/", "/") : path;
    assert.deepEqual(alternateUrls(document), new Map([
      ["en", productionOrigin + englishPath],
      ["pt-BR", `${productionOrigin}/pt${englishPath}`],
      ["x-default", productionOrigin + englishPath],
    ]));
    assertFavicon(document);
    const socialImagePath = `/assets/social-${pt ? "pt" : "en"}-v3.png`;
    const socialImageUrl = productionOrigin + socialImagePath;
    const socialImageAlt = pt
      ? "Guilherme Nunes — Engenharia de Software Além do Código"
      : "Guilherme Nunes — Engineering Software Beyond Code";
    assert.equal(document.head.querySelector('meta[property="og:image"]').content, socialImageUrl);
    assert.equal(document.head.querySelector('meta[property="og:image:alt"]').content, socialImageAlt);
    assert.equal(document.head.querySelector('meta[name="twitter:card"]').content, "summary_large_image");
    assert.equal(document.head.querySelector('meta[name="twitter:image"]').content, socialImageUrl);
    assert.equal(document.head.querySelector('meta[name="twitter:image:alt"]').content, socialImageAlt);
    const socialImage = readFileSync(join(output, socialImagePath));
    assert.equal(socialImage.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const width = document.head.querySelector('meta[property="og:image:width"]').content;
    const height = document.head.querySelector('meta[property="og:image:height"]').content;
    assert.equal(width, "1200");
    assert.equal(height, "627");
    assert.equal(socialImage.readUInt32BE(16), Number(width));
    assert.equal(socialImage.readUInt32BE(20), Number(height));
    const languageToggle = document.querySelector(".language-toggle");
    assert.equal(languageToggle.getAttribute("href"), pt ? path.replace("/pt/", "/") : "/pt" + path);
    assert.deepEqual([...languageToggle.querySelectorAll(".lang-opt")].map((option) => option.textContent), ["EN", "PT"]);
    const selectedLanguage = languageToggle.querySelector('.lang-opt[aria-current="true"]');
    assert.equal(selectedLanguage.textContent, pt ? "PT" : "EN");
    assert.equal(languageToggle.querySelectorAll(".lang-indicator").length, 1);
    assert(selectedLanguage.querySelector('.lang-indicator[aria-hidden="true"]'));
    const ids = [...document.querySelectorAll("[id]")].map((node) => node.id);
    assert.equal(new Set(ids).size, ids.length, "duplicate IDs");
    const home = pt ? "/pt/" : "/";
    const homepage = path === home;
    assert.equal(Boolean(document.querySelector('.hero-stage .hero-stardust[aria-hidden="true"]')), homepage);
    assert.equal(document.querySelector(".hero-stardust canvas"), null);
    const header = document.querySelector(".site-header");
    const brandLogo = header.querySelector(".brand img");
    assert.equal(brandLogo.getAttribute("src"), "/gn-shiplap.svg");
    assert.equal(brandLogo.getAttribute("alt"), "");
    assert.equal(brandLogo.getAttribute("loading"), "eager");
    assert.equal(brandLogo.getAttribute("srcset"), null);
    assert.equal(brandLogo.width, 32);
    assert.equal(brandLogo.height, 26);
    const idsInOrder = ["work", "about", "toolkit", "education", "contact"];
    const labels = pt ? ["Projetos", "Sobre", "Stack", "Formação", "Contato"] : ["Work", "About", "Stack", "Education", "Contact"];
    for (const nav of header.querySelectorAll("nav")) {
      assert.deepEqual([...nav.querySelectorAll("a")].map((link) => link.getAttribute("href")), idsInOrder.map((id) => `${home}#${id}`));
      assert.deepEqual([...nav.querySelectorAll(".nav-label, .curtain-label")].map((label) => label.textContent), labels);
      assert.equal(nav.querySelector("svg"), null);
      assert.deepEqual([...nav.querySelectorAll('a[aria-current="location"]')].map((link) => link.getAttribute("href")), homepage ? [] : [`${home}#work`]);
    }
    assert.equal(header.querySelector(".brand").getAttribute("href"), homepage ? `${home}#top` : home);
    assert.equal(header.hasAttribute("data-content"), !homepage);
    const curtain = header.querySelector("#mobile-navigation");
    assert.equal(header.querySelector("#mobile-menu-toggle").getAttribute("aria-controls"), curtain.id);
    assert.equal(curtain.dataset.phase, "closed");
    assert(curtain.hasAttribute("inert"));
    assert.equal(curtain.querySelector(".curtain-language-link").getAttribute("href"), languageToggle.getAttribute("href"));
    assert.deepEqual([...curtain.querySelectorAll(".curtain-number")].map((number) => number.textContent), ["01", "02", "03", "04", "05"]);
    const [footer] = document.querySelectorAll("footer");
    assert.equal(document.querySelectorAll("footer").length, 1);
    assert.match(footer.querySelector("small").textContent, /^© \d{4} Guilherme Nunes$/);
    assert.equal(footer.querySelector("a").getAttribute("href"), "#top");
    assert.equal(footer.querySelector("a").textContent, pt ? "Voltar ao topo" : "Back to top");
    if (homepage) {
      assert.equal(document.querySelectorAll("main > section").length, 6);
      assert.equal(document.querySelector("#work").nextElementSibling.id, "about");
      const workTitle = document.querySelector("#work-title");
      assert.equal(workTitle.textContent, pt ? "Sistemas na prática" : "Systems in practice");
      assert.equal(workTitle.querySelector(".work-heading-accent").textContent, pt ? "prática" : "practice");
      const work = document.querySelector("#work");
      assert.equal(work.querySelector(".work-eyebrow").textContent, pt ? "Projetos em destaque" : "Featured Projects");
      assert.equal(work.querySelector(".project-progress-count").textContent, "01 / 04");
      const projects = [...work.querySelectorAll("article")];
      assert.deepEqual(projects.map((card) => card.dataset.project), keys);
      assert.deepEqual(projects.map((card) => card.querySelector("h3").textContent), ["P1Grid", "CarbonHunter", "AguiaX", "Crypto DCA Simulator"]);
      assert(!work.querySelector("button, [inert], [data-stacked]"));
      for (const card of projects) {
        const key = card.dataset.project;
        assert.equal(card.querySelector(".project-case-link").getAttribute("href"), `${pt ? "/pt" : ""}/projects/${key}/`);
        assert.equal(card.querySelectorAll('.project-links a[href^="https://github.com/"]').length, key === "p1grid" ? 0 : 1);
        assert.equal(card.querySelectorAll(".diagram-node").length, 5);
        assert.equal(card.querySelectorAll(".diagram-connector").length, 4);
      }
      const about = document.querySelector("#about");
      const toolkit = about.nextElementSibling;
      assert.equal(toolkit.id, "toolkit");
      assert.equal(toolkit.querySelector("h2").textContent, pt ? "Tecnologia com propósito" : "Tools with purpose");
      assert.equal(toolkit.querySelector("#toolkit-backend").textContent, pt ? "Engenharia Backend" : "Backend Engineering");
      assert.equal(toolkit.querySelector(".toolkit-intro, .toolkit-domain-description"), null);
      const backend = toolkit.querySelector(".toolkit-primary");
      assert.equal(toolkit.querySelectorAll(".toolkit-domain").length, 1);
      assert.equal(backend.querySelector("[data-emphasis]"), null);
      const logos = [...backend.querySelectorAll(".logoloop__list button")];
      assert.deepEqual(logos.map((button) => button.getAttribute("aria-label")), [
        "Java", "Spring Boot", "Kotlin", "C# / .NET", "Ruby on Rails", "PostgreSQL", "Docker",
      ]);
      assert.equal(backend.querySelector(".logoloop__tip").textContent, "Java");
      assert.equal(backend.querySelectorAll('.logoloop__list button[tabindex="0"]').length, 1);
      const caption = backend.querySelector(".toolkit-spotlight-caption");
      assert.equal(caption.textContent, "Java");
      assert.equal(caption.querySelector("button"), null);
      assert.equal(caption.querySelectorAll(".toolkit-spotlight-segment").length, logos.length);
      assert(backend.querySelector(`button[aria-label="${pt ? "Pausar rotação de tecnologias" : "Pause technology spotlight"}"]`));
      for (const [index, technology] of backendTechnologies.entries()) {
        const logo = logos[index];
        const dialog = document.getElementById(logo.getAttribute("aria-controls"));
        assert.equal(logo.querySelector("img").getAttribute("src"), `/assets/toolkit/${technology.icon}.svg`);
        assert(dialog.matches('[role="dialog"][hidden]'));
        assert.equal(logo.getAttribute("aria-expanded"), "false");
      }
      assert.equal(backend.querySelectorAll('[role="dialog"]').length, 1);
      const principles = backend.nextElementSibling;
      assert(principles.matches("ol.toolkit-principles"));
      assert.deepEqual([...principles.children].map((item) => [
        item.querySelector(".toolkit-principle-number").textContent,
        item.querySelector("h3").textContent,
        item.querySelector("p").textContent,
      ]), pt ? [
        ["01", "Compreender antes de construir", "A tecnologia é um meio para solucionar um problema, não o ponto de partida."],
        ["02", "Tornar a complexidade gerenciável", "Boas abstrações facilitam a compreensão, a evolução e a manutenção dos sistemas."],
        ["03", "Compreender os trade-offs", "Toda decisão técnica envolve concessões. A boa engenharia exige compreendê-las e fazer escolhas conscientes de acordo com o contexto."],
      ] : [
        ["01", "Understand before building", "Technology is a means of solving a problem, not the starting point."],
        ["02", "Make complexity manageable", "Good abstractions should make systems easier to understand, change and maintain."],
        ["03", "Understand the trade-offs", "Every technical decision comes with compromises. Good engineering is about understanding them and making deliberate choices based on context."],
      ]);
      assert.equal(about.querySelector(".about-philosophy, .about-principles"), null);
      const education = toolkit.nextElementSibling;
      assert.equal(education.id, "education");
      const contact = education.nextElementSibling;
      assert.equal(contact.id, "contact");
      assert.equal(contact.nextElementSibling, null);
      assert.equal(contact.querySelector("h2").textContent, pt ? "Vamos conversar" : "Let's connect");
      assert.equal(contact.querySelector(".contact-heading-accent").textContent, pt ? "conversar" : "connect");
      assert.equal(contact.querySelector(".contact-primary").textContent, pt ? "Entre em contato" : "Get in touch");
      assert.equal(document.querySelector('.hero-links[role="group"]').getAttribute("aria-label"), pt ? "Redes sociais e contato" : "Social links");
      assert.equal(contact.querySelector(".contact-primary").getAttribute("href"), document.querySelector('.hero-links a[href^="mailto:"]').getAttribute("href"));
      const heroSocialLinks = [...document.querySelectorAll(".hero-links a")];
      const contactSocialLinks = [...contact.querySelectorAll(".contact-links a")];
      assert.deepEqual(contactSocialLinks.map((link) => link.getAttribute("href")), heroSocialLinks.map((link) => link.getAttribute("href")));
      for (const links of [heroSocialLinks, contactSocialLinks]) {
        assert.deepEqual(links.map((link) => link.getAttribute("aria-label")), ["GitHub", "LinkedIn", pt ? "E-mail" : "Email"]);
        assert(links.every((link) => link.textContent.trim() === "" && link.querySelector("img")));
      }
      assert.equal(education.querySelector("h2").textContent, pt ? "Aprendizado contínuo" : "Continuous learning");
      assert.equal(education.querySelector(".education-progression, .education-primary"), null);
      const [mba, fiap, wagon] = education.querySelectorAll(".education-records > li");
      assert.deepEqual(
        [...education.querySelectorAll(".education-record h3")].map((item) => item.textContent),
        pt
          ? ["MBA em Engenharia de Software", "Análise e Desenvolvimento de Sistemas", "Bootcamp de Desenvolvimento Web Full Stack"]
          : ["MBA in Software Engineering", "Systems Analysis and Development", "Full Stack Web Development Bootcamp"],
      );
      assert.equal(mba.getAttribute("aria-current"), "step");
      assert.equal(mba.querySelector(".education-status").textContent, pt ? "EM ANDAMENTO" : "IN PROGRESS");
      assert.equal(education.querySelector('[aria-current="step"] time, .education-international time'), null);
      assert.equal(fiap.querySelector(".education-period").textContent, "2025 – 2026");
      assert.equal(fiap.querySelector('time[datetime="2026"]').hasAttribute("aria-label"), false);
      assert.equal(fiap.hasAttribute("aria-current"), false);
      assert.equal(fiap.querySelector(".education-status"), null);
      assert.equal(fiap.querySelector("img").getAttribute("src"), "/assets/education/fiap.svg");
      assert.equal(wagon.querySelector(".education-period").textContent, "2024");
      assert.equal(education.querySelectorAll(".education-record img").length, 3);
      assert.equal(education.querySelector("#education-professional-title, details"), null);
      const international = education.querySelector(".education-international");
      assert.equal(international.querySelector("h3").textContent, pt ? "Formação Internacional" : "International Education");
      const locations = [...international.querySelectorAll(".education-location")].map((entry) =>
        [".education-country", "h4", ".education-course-title", ".education-institution"].map((selector) => entry.querySelector(selector).textContent),
      );
      assert.deepEqual(locations, pt ? [
        ["Reino Unido", "Londres.", "Ciência de Dados Aplicada", "Bayswater"],
        ["Reino Unido", "Liverpool.", "Estudos de Língua Inglesa", "Kaplan International Languages"],
        ["Alemanha", "Munique.", "Estudos de Língua Alemã", "DiD - Deutsch Institut München"],
      ] : [
        ["United Kingdom", "London.", "Applied Data Science", "Bayswater"],
        ["United Kingdom", "Liverpool.", "English Language Studies", "Kaplan International Languages"],
        ["Germany", "Munich.", "German Language Studies", "DiD - Deutsch Institut München"],
      ]);
      assert.equal(document.querySelector("#about-title").textContent.trim(), pt
        ? "Um caminho diferente até a engenharia de software"
        : "A different path to engineering");
      assert.equal(document.querySelector(".about-opening").textContent, pt
        ? "Minha trajetória reúne Direito e engenharia de software"
        : "My background brings together law and software engineering");
      assert.deepEqual(
        [...document.querySelectorAll(".about-journey-steps > li")].map((item) => item.textContent),
        pt ? ["Direito", "Desenvolvimento de Software", "Engenharia de Software"]
          : ["Law", "Software Development", "Software Engineering"],
      );
      assert.deepEqual(
        [...document.querySelector(".about-narrative").children].map((child) => child.classList[0]),
        ["about-copy", "about-journey", "about-resume"],
      );
      const portrait = document.querySelector("#about img");
      assert.equal(about.querySelector("canvas"), null);
      assert.equal(portrait.alt, pt ? "Retrato de Guilherme Nunes" : "Portrait of Guilherme Nunes");
      assert.equal(portrait.getAttribute("src"), "/assets/about-640.webp");
      assert.equal(portrait.getAttribute("loading"), "lazy");
      assert.equal(portrait.width, 1071);
      assert.equal(portrait.height, 1469);
      const portraitSizes = [512, 640, 1071];
      assert.deepEqual(portrait.getAttribute("srcset").split(", "), portraitSizes.map((width) => `/assets/about-${width}.webp ${width}w`));
      assert(portrait.getAttribute("sizes").startsWith("auto, "));
      for (const width of portraitSizes) assert(existsSync(join(output, `assets/about-${width}.webp`)));
    } else {
      const project = path.split("/").at(-2);
      const index = keys.indexOf(project);
      const projectPrefix = pt ? "/pt/projects/" : "/projects/";
      const chapters = ["overview", "architecture", "decisions", "delivery"];
      if (project === "carbon") chapters.push("evidence");
      if (project !== "p1grid") chapters.push("sources");
      for (const selector of [".case-chapters-desktop", ".case-chapters-mobile"]) {
        const links = [...document.querySelectorAll(`${selector} a`)];
        assert.deepEqual(links.map((link) => link.hash), chapters.map((id) => `#${id}`));
        assert(chapters.every((id) => document.getElementById(id)?.tagName === "SECTION"));
      }
      assert.equal(document.querySelector(".case-back").getAttribute("href"), pt ? "/pt/#work" : "/#work");
      assert.equal(document.querySelector(".case-previous")?.getAttribute("href"), index > 0 ? `${projectPrefix}${keys[index - 1]}/` : undefined);
      assert.equal(document.querySelector(".case-next")?.getAttribute("href"), index < keys.length - 1 ? `${projectPrefix}${keys[index + 1]}/` : undefined);
      if (project === "carbon") {
        const [runtime, delivery] = document.querySelectorAll("#architecture .case-blueprint-pair > figure");
        const nodes = (figure) => [...figure.querySelectorAll(".case-visual > .explorer-diagram-flow .diagram-node strong")].map((node) => node.textContent);
        assert.deepEqual(nodes(runtime), [pt ? "Cliente HTTP" : "HTTP client", "ASP.NET Core 8", "MongoDB"]);
        assert.deepEqual(nodes(delivery).slice(0, 2), ["GitHub Actions", "Docker Hub"]);
        assert.equal(document.querySelector("#evidence time").dateTime, "2026-10-12");
        assert.equal(document.querySelector("#evidence dialog img").getAttribute("src"), "/assets/carbon-pipeline.png");
      }
    }
    const resumes = [...document.querySelectorAll(".resume-link")];
    assert.equal(resumes.length, homepage ? 3 : 1);
    for (const resume of resumes) {
      assert.equal(resume.getAttribute("href"), pt ? "/resume-pt.pdf" : "/resume-en.pdf");
      assert.equal(resume.target, "_blank");
      assert.equal(resume.rel, "noopener noreferrer");
      if (homepage) assert.equal(resume.getAttribute("aria-label"), pt ? "Ver currículo (PDF)" : "View résumé (PDF)");
      else assert.equal(resume.textContent.trim(), pt ? "Ver currículo · PDF" : "View résumé · PDF");
    }
    for (const node of document.querySelectorAll(
      "a[href],img[src],script[src],link[href],source[srcset]",
    )) {
      const raw =
        node.getAttribute("href") ||
        node.getAttribute("src") ||
        node.getAttribute("srcset");
      const url = new URL(raw, productionUrl);
      if (node.tagName === "A" && node.target === "_blank") {
        assert(node.relList.contains("noopener") && node.relList.contains("noreferrer"), `${path}: missing external link protection for ${raw}`);
      }
      if (url.origin !== productionOrigin) continue;
      let file = join(output, decodeURIComponent(url.pathname));
      if (existsSync(file) && statSync(file).isDirectory())
        file = join(file, "index.html");
      assert(existsSync(file), `${path}: missing ${raw}`);
      if (url.hash && documents.has(url.pathname))
        assert(
          documents.get(url.pathname).getElementById(url.hash.slice(1)),
          `missing fragment ${raw}`,
        );
      if (node.tagName === "IMG") {
        assert(node.alt || node.closest('[aria-hidden="true"]'), "images need alternative text unless decorative");
        assert(node.width > 0);
        assert(node.height > 0);
      }
    }
    assert(
      !document.documentElement.innerHTML.includes("chatgpt.site"),
      "prototype URL leaked into export",
    );
    assert(
      !document.documentElement.innerHTML.includes("ref/"),
      "local reference directory leaked into export",
    );
  });
test("the static export serves both localized résumé PDFs as supplied", () => {
  assert.equal(existsSync(join(output, "resume.pdf")), false);
  for (const lang of ["en", "pt"]) {
    const name = `resume-${lang}.pdf`;
    const pdf = readFileSync(join(output, name));
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.deepEqual(pdf, readFileSync(new URL(`../public/${name}`, import.meta.url)));
  }
});
test("the static export serves the Shiplap SVGs", () => {
  for (const name of ["gn-shiplap.svg", "gn-favicon-16.svg", "gn-favicon-32.svg"]) {
    assert.deepEqual(readFileSync(join(output, name)), readFileSync(new URL(`../public/${name}`, import.meta.url)));
  }
});
test("localized privacy notices are available as static, untracked destinations", () => {
  for (const [locale, path, home, title, days] of [
    ["en", "/privacy/", "/", "Analytics privacy notice", "180 days"],
    ["pt-BR", "/pt/privacy/", "/pt/", "Aviso de privacidade sobre análise de uso", "180 dias"],
  ]) {
    const document = new JSDOM(readFileSync(join(output, path, "index.html"), "utf8")).window.document;
    assert.equal(document.documentElement.lang, locale);
    assert.equal(document.querySelector("h1").textContent, title);
    assertFavicon(document);
    assert.equal(document.querySelector('link[rel="canonical"]').href, productionOrigin + path);
    assert.deepEqual(alternateUrls(document), new Map([
      ["en", productionOrigin + "/privacy/"],
      ["pt-BR", productionOrigin + "/pt/privacy/"],
    ]));
    assert.equal(document.querySelector("main a").getAttribute("href"), `${home}#contact`);
    assert.equal(new URL(document.querySelector('main a[href^="https://policies.google.com/"]').href).searchParams.get("hl"), locale);
    assert(document.querySelector("main").textContent.includes(days));
    assert.equal(document.querySelector('script[src*="googletagmanager.com"], .analytics-preferences'), null);
  }
});
test("sitemap covers all ten routes and robots uses the production origin", () => {
  const map = readFileSync(join(output, "sitemap.xml"), "utf8");
  for (const path of paths)
    assert(map.includes(`<loc>${productionOrigin}${path}</loc>`));
  assert(
    readFileSync(join(output, "robots.txt"), "utf8").includes(
      productionOrigin + "/sitemap.xml",
    ),
  );
});

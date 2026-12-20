// Curated IT vocabulary used to find job-relevant technical skills in a CV.
// Each entry has a canonical display name and the aliases that should count
// as that skill. Matching is deterministic and case-insensitive.
export const IT_KEYWORDS = [
  // Programming languages
  { category: "Languages", name: "JavaScript", aliases: ["javascript", "js"] },
  { category: "Languages", name: "TypeScript", aliases: ["typescript", "ts"] },
  { category: "Languages", name: "Python", aliases: ["python"] },
  { category: "Languages", name: "Java", aliases: ["java"] },
  { category: "Languages", name: "C++", aliases: ["c++", "cpp"] },
  { category: "Languages", name: "C#", aliases: ["c#", "csharp"] },
  { category: "Languages", name: "Go", aliases: ["golang", "go"] },
  { category: "Languages", name: "Rust", aliases: ["rust"] },
  { category: "Languages", name: "PHP", aliases: ["php"] },
  { category: "Languages", name: "Ruby", aliases: ["ruby"] },
  { category: "Languages", name: "Swift", aliases: ["swift"] },
  { category: "Languages", name: "Kotlin", aliases: ["kotlin"] },
  { category: "Languages", name: "Scala", aliases: ["scala"] },
  { category: "Languages", name: "R", aliases: ["r programming", "r language"] },
  { category: "Languages", name: "MATLAB", aliases: ["matlab"] },
  { category: "Languages", name: "SQL", aliases: ["sql"] },
  { category: "Languages", name: "HTML", aliases: ["html"] },
  { category: "Languages", name: "CSS", aliases: ["css"] },
  { category: "Languages", name: "Bash / Shell", aliases: ["bash", "shell scripting"] },
  { category: "Languages", name: "PowerShell", aliases: ["powershell"] },

  // Frameworks and libraries
  { category: "Frameworks", name: "React", aliases: ["react", "reactjs"] },
  { category: "Frameworks", name: "Angular", aliases: ["angular", "angularjs"] },
  { category: "Frameworks", name: "Vue", aliases: ["vue", "vuejs"] },
  { category: "Frameworks", name: "Node.js", aliases: ["node.js", "nodejs", "node js"] },
  { category: "Frameworks", name: "Express", aliases: ["express.js", "expressjs"] },
  { category: "Frameworks", name: "Django", aliases: ["django"] },
  { category: "Frameworks", name: "Flask", aliases: ["flask"] },
  { category: "Frameworks", name: "FastAPI", aliases: ["fastapi"] },
  { category: "Frameworks", name: "Spring Boot", aliases: ["spring boot", "springboot"] },
  { category: "Frameworks", name: "Laravel", aliases: ["laravel"] },
  { category: "Frameworks", name: "Ruby on Rails", aliases: ["ruby on rails", "rails"] },
  { category: "Frameworks", name: ".NET", aliases: [".net", "dotnet", "asp.net"] },
  { category: "Frameworks", name: "Next.js", aliases: ["next.js", "nextjs"] },
  { category: "Frameworks", name: "NestJS", aliases: ["nestjs", "nest.js"] },
  { category: "Frameworks", name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss"] },
  { category: "Frameworks", name: "Bootstrap", aliases: ["bootstrap"] },
  { category: "Frameworks", name: "Redux", aliases: ["redux"] },
  { category: "Frameworks", name: "jQuery", aliases: ["jquery"] },
  { category: "Frameworks", name: "React Native", aliases: ["react native"] },

  // Databases
  { category: "Databases", name: "MySQL", aliases: ["mysql"] },
  { category: "Databases", name: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { category: "Databases", name: "MongoDB", aliases: ["mongodb", "mongo"] },
  { category: "Databases", name: "Redis", aliases: ["redis"] },
  { category: "Databases", name: "SQLite", aliases: ["sqlite"] },
  { category: "Databases", name: "Oracle Database", aliases: ["oracle database", "oracle db"] },
  { category: "Databases", name: "SQL Server", aliases: ["sql server", "mssql"] },
  { category: "Databases", name: "Elasticsearch", aliases: ["elasticsearch"] },
  { category: "Databases", name: "DynamoDB", aliases: ["dynamodb"] },
  { category: "Databases", name: "Firebase", aliases: ["firebase"] },

  // Cloud and DevOps
  { category: "Cloud / DevOps", name: "AWS", aliases: ["aws", "amazon web services"] },
  { category: "Cloud / DevOps", name: "Microsoft Azure", aliases: ["azure"] },
  { category: "Cloud / DevOps", name: "Google Cloud", aliases: ["gcp", "google cloud"] },
  { category: "Cloud / DevOps", name: "Docker", aliases: ["docker"] },
  { category: "Cloud / DevOps", name: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { category: "Cloud / DevOps", name: "Jenkins", aliases: ["jenkins"] },
  { category: "Cloud / DevOps", name: "GitHub Actions", aliases: ["github actions"] },
  { category: "Cloud / DevOps", name: "GitLab CI", aliases: ["gitlab ci"] },
  { category: "Cloud / DevOps", name: "Terraform", aliases: ["terraform"] },
  { category: "Cloud / DevOps", name: "Ansible", aliases: ["ansible"] },
  { category: "Cloud / DevOps", name: "Linux", aliases: ["linux"] },
  { category: "Cloud / DevOps", name: "Git", aliases: ["git"] },
  { category: "Cloud / DevOps", name: "CI/CD", aliases: ["ci/cd", "cicd", "continuous integration"] },
  { category: "Cloud / DevOps", name: "Nginx", aliases: ["nginx"] },
  { category: "Cloud / DevOps", name: "Prometheus", aliases: ["prometheus"] },
  { category: "Cloud / DevOps", name: "Grafana", aliases: ["grafana"] },
  { category: "Cloud / DevOps", name: "Serverless", aliases: ["serverless"] },

  // Data and AI
  { category: "Data / AI", name: "Machine Learning", aliases: ["machine learning", "ml"] },
  { category: "Data / AI", name: "Deep Learning", aliases: ["deep learning"] },
  { category: "Data / AI", name: "Artificial Intelligence", aliases: ["artificial intelligence", "ai"] },
  { category: "Data / AI", name: "TensorFlow", aliases: ["tensorflow"] },
  { category: "Data / AI", name: "PyTorch", aliases: ["pytorch", "torch"] },
  { category: "Data / AI", name: "Pandas", aliases: ["pandas"] },
  { category: "Data / AI", name: "NumPy", aliases: ["numpy"] },
  { category: "Data / AI", name: "Scikit-learn", aliases: ["scikit-learn", "sklearn"] },
  { category: "Data / AI", name: "Natural Language Processing", aliases: ["natural language processing", "nlp"] },
  { category: "Data / AI", name: "Data Analysis", aliases: ["data analysis"] },
  { category: "Data / AI", name: "Data Visualization", aliases: ["data visualization"] },
  { category: "Data / AI", name: "Tableau", aliases: ["tableau"] },
  { category: "Data / AI", name: "Power BI", aliases: ["power bi", "powerbi"] },
  { category: "Data / AI", name: "Apache Spark", aliases: ["spark", "pyspark"] },
  { category: "Data / AI", name: "Hadoop", aliases: ["hadoop"] },
  { category: "Data / AI", name: "LLM", aliases: ["llm", "large language model"] },
  { category: "Data / AI", name: "Generative AI", aliases: ["generative ai", "genai"] },
  { category: "Data / AI", name: "Computer Vision", aliases: ["computer vision"] },

  // Engineering practices
  { category: "Practices", name: "REST API", aliases: ["rest api", "restful api", "restful"] },
  { category: "Practices", name: "GraphQL", aliases: ["graphql"] },
  { category: "Practices", name: "Microservices", aliases: ["microservices"] },
  { category: "Practices", name: "Agile", aliases: ["agile"] },
  { category: "Practices", name: "Scrum", aliases: ["scrum"] },
  { category: "Practices", name: "Object-Oriented Programming", aliases: ["object-oriented programming", "oop"] },
  { category: "Practices", name: "Data Structures", aliases: ["data structures"] },
  { category: "Practices", name: "Algorithms", aliases: ["algorithms"] },
  { category: "Practices", name: "Unit Testing", aliases: ["unit testing", "jest", "pytest"] },
  { category: "Practices", name: "JWT", aliases: ["jwt", "json web token"] },
  { category: "Practices", name: "OAuth", aliases: ["oauth"] },
  { category: "Practices", name: "WebSocket", aliases: ["websocket", "web sockets"] },
  { category: "Practices", name: "MVC", aliases: ["mvc"] },
  { category: "Practices", name: "DevOps", aliases: ["devops"] },
  { category: "Practices", name: "Cybersecurity", aliases: ["cybersecurity", "information security"] },
  { category: "Practices", name: "Design Patterns", aliases: ["design patterns"] }
];

function normalize(value) {
  if (typeof value !== "string") return "";
  return ` ${value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#./-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function containsAlias(normalizedText, alias) {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Boundaries stop short aliases from matching inside longer words
  // (e.g. "js" in "json", "go" in "google", "java" in "javascript").
  return new RegExp(`(^|[^a-z0-9])${escaped}(?![a-z0-9])`).test(normalizedText);
}

export function findItKeywords(text) {
  const normalized = normalize(text);
  return IT_KEYWORDS.filter((keyword) =>
    keyword.aliases.some((alias) => containsAlias(normalized, alias))
  ).map((keyword) => keyword.name);
}

export function itKeywordMatch(resumeText, jobDescription) {
  const jobKeywords = findItKeywords(jobDescription);
  const resumeKeywords = new Set(findItKeywords(resumeText));
  const matched = jobKeywords.filter((name) => resumeKeywords.has(name));
  const missing = jobKeywords.filter((name) => !resumeKeywords.has(name));
  const coverage = jobKeywords.length
    ? Math.round((matched.length / jobKeywords.length) * 100)
    : null;

  return {
    jobKeywords,
    matched,
    missing,
    matchedCount: matched.length,
    missingCount: missing.length,
    coverage
  };
}

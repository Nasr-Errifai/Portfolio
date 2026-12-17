"""Nasr Errifai's real portfolio content, used to seed local JSON storage."""

SEED = {
    "profile": {
        "name": "Nasr Errifai",
        "role": "AI & Data Science engineering student",
        "school": "EMSI 4IIR",
        "location": "Casablanca, Morocco",
        "headline": "I build ML-powered recruitment tools",
        "about": (
            "Engineering student in Computer Engineering (Génie Informatique), "
            "specialising in AI & Data Science at EMSI. I build full-stack web "
            "applications with machine learning: semantic CV matching, REST APIs "
            "and clean React interfaces."
        ),
        "availability": "Looking for an internship / PFE (end-of-studies internship)",
        "internship_length": "",
        "email": "errnasr@gmail.com",
        "linkedin": "https://www.linkedin.com/in/nasr-errifai-5ab6413ba/",
        "github": "https://github.com/Nasr-Errifai",
        "website": "https://nasr-errifai.github.io",
        "photo": "/assets/photo.png",
        "cv": "/assets/CV_Errifai_Nasr.pdf",
        "services": [
            "Machine Learning",
            "Semantic Search & Embeddings",
            "Prompt Engineering",
            "Data Analysis & SQL",
            "REST API Development",
            "Full-Stack Web (React)",
            "Database Design",
            "NoSQL",
            "Role-Based Access Control",
            "Responsive Design",
            "AI Integration",
            "Version Control & Deployment",
        ],
        "languages": [
            {"name": "Arabic", "level": "Native"},
            {"name": "French", "level": "Professional"},
            {"name": "English", "level": "Professional"},
        ],
        "sections": {
            "about": True, "projects": True, "hirelink": True, "skills": True,
            "education": True, "certificates": True, "contact": True,
        },
    },
    "projects": [
        {
            "id": 1,
            "slug": "hirelink",
            "title": "HireLink",
            "featured": True,
            "visible": True,
            "sort_order": 0,
            "problem": "Recruiters lose time reading CVs that do not match the job.",
            "description": (
                "AI-assisted recruitment platform: CVs (PDF/DOCX) and job offers are "
                "converted to embeddings and compared by semantic similarity, with "
                "match explanations (acquired/missing skills, experience, education, "
                "location) and improvement advice. Candidate, recruiter and admin "
                "spaces with token authentication. Built alone over about one month "
                "as an end-of-third-year project."
            ),
            "tags": ["React", "TypeScript", "Tailwind CSS", "FastAPI", "PostgreSQL", "pgvector", "Embeddings"],
            "github": "https://github.com/Nasr-Errifai/hirelink",
            "live": "",
            "execute": "GitHub Codespaces + run commands in the repo README (needs Supabase + embeddings provider keys).",
        },
        {
            "id": 2,
            "slug": "nexfit",
            "title": "NexFit",
            "featured": True,
            "visible": True,
            "sort_order": 1,
            "problem": "People need training programs and progress tracking in one place.",
            "description": (
                "Fitness platform with training programs, progress tracking and "
                "explainable recommendations. React/TypeScript frontend, FastAPI "
                "backend, Supabase PostgreSQL with Auth and Storage."
            ),
            "tags": ["React", "TypeScript", "Tailwind CSS", "FastAPI", "Supabase"],
            "github": "https://github.com/Nasr-Errifai/NexFit",
            "live": "",
            "execute": "GitHub Codespaces + run commands in the repo README.",
        },
        {
            "id": 3,
            "slug": "eventsma",
            "title": "EventsMa",
            "featured": False,
            "visible": True,
            "sort_order": 2,
            "problem": "Moroccan events need simple discovery and secure ticketing.",
            "description": (
                "Event discovery and online ticketing platform (EMSI academic project): "
                "event and ticket management, online payment with Stripe, secure QR "
                "codes signed with HMAC and validated at entry, roles for client, "
                "organizer, agent and administrator, JWT authentication."
            ),
            "tags": ["React", "Vite", "Tailwind CSS", "Django REST", "PostgreSQL", "Stripe", "JWT"],
            "github": "https://github.com/Nasr-Errifai/EventsMa",
            "live": "",
            "execute": "Frontend runs in the browser via StackBlitz; full stack via Codespaces.",
        },
        {
            "id": 4,
            "slug": "bazart",
            "title": "BazArt",
            "featured": False,
            "visible": True,
            "sort_order": 3,
            "problem": "Moroccan artisans need an online shop to sell their products.",
            "description": (
                "Marketplace for Moroccan artisans (academic project): catalogue by "
                "categories, product pages, cart and orders with delivery choice and "
                "status tracking, client space with registration and profile."
            ),
            "tags": ["React", "Django REST", "React Router"],
            "github": "https://github.com/Nasr-Errifai/BazArt",
            "live": "",
            "execute": "Full stack via GitHub Codespaces: Django backend, then React frontend (npm start).",
        },
        {
            "id": 5,
            "slug": "portfolio",
            "title": "Portfolio",
            "featured": False,
            "visible": True,
            "sort_order": 4,
            "problem": "A personal site to present projects, skills and certificates.",
            "description": (
                "Previous personal portfolio built with React, Vite, Tailwind CSS and "
                "Framer Motion, with Supabase for content."
            ),
            "tags": ["React", "Vite", "Tailwind CSS", "Framer Motion", "Supabase"],
            "github": "https://github.com/Nasr-Errifai/Portfolio",
            "live": "https://nasr-errifai.github.io",
            "execute": "Runs in the browser via StackBlitz, or npm install && npm run dev.",
        },
    ],
    "certificates": [
        {"id": 1, "title": "Introduction to Machine Learning", "issuer": "Duke University", "topic": "Machine Learning", "verify_url": "", "visible": True, "sort_order": 0},
        {"id": 2, "title": "Prompt Engineering for ChatGPT", "issuer": "Vanderbilt University", "topic": "Generative AI", "verify_url": "", "visible": True, "sort_order": 1},
        {"id": 3, "title": "NoSQL systems", "issuer": "Universidad Nacional Autónoma de México", "topic": "Databases", "verify_url": "", "visible": True, "sort_order": 2},
        {"id": 4, "title": "Mastering Advanced SQL Queries", "issuer": "Coursera", "topic": "SQL", "verify_url": "", "visible": True, "sort_order": 3},
        {"id": 5, "title": "SQL in Action: Writing and Optimizing Queries", "issuer": "Coursera", "topic": "SQL", "verify_url": "", "visible": True, "sort_order": 4},
        {"id": 6, "title": "Step Into SQL: From Zero to Querying Databases", "issuer": "Coursera", "topic": "SQL", "verify_url": "", "visible": True, "sort_order": 5},
        {"id": 7, "title": "Introduction à la programmation orientée objet en C++", "issuer": "EPFL", "topic": "Programming", "verify_url": "", "visible": True, "sort_order": 6},
    ],
    "skills": [
        {"category": "Languages", "items": ["Python", "TypeScript", "JavaScript", "SQL", "PHP", "Java", "C++"]},
        {"category": "AI & Data", "items": ["Machine Learning", "Embeddings / Semantic Search", "Prompt Engineering"]},
        {"category": "Back-End", "items": ["FastAPI", "Django REST", "Laravel", "REST APIs", "JWT"]},
        {"category": "Front-End", "items": ["React", "Tailwind CSS", "Bootstrap", "HTML5", "CSS3"]},
        {"category": "Databases", "items": ["PostgreSQL", "pgvector", "Supabase", "MongoDB", "MySQL", "SQL Server", "Oracle", "SQLite"]},
        {"category": "Tools", "items": ["Git", "GitHub", "GitLab", "GitHub Actions", "Linux", "Figma", "UML", "pytest"]},
    ],
    "education": [
        {
            "id": 1,
            "period": "2025 – 2028",
            "title": "Computer Engineering (Génie Informatique) — AI & Data Science",
            "school": "EMSI, 4th year (4IIR)",
            "description": "Engineering cycle, specialisation in Artificial Intelligence and Data Science.",
        },
        {
            "id": 2,
            "period": "2023 – 2025",
            "title": "Digital Development (Développement Digital) — Full Stack Web",
            "school": "ISTA Settat (OFPPT)",
            "description": "Specialised technician diploma in digital development, web full-stack option.",
        },
        {
            "id": 3,
            "period": "2022",
            "title": "Baccalauréat Sciences Physiques",
            "school": "Lycée Khalid Ben Oualid",
            "description": "",
        },
    ],
    "messages": [],
    "visits": [],
}

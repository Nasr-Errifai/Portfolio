-- Nasr Errifai portfolio — seed data (real content). Run after schema.sql.

insert into public.profile (id, data) values (1, '{"name": "Nasr Errifai", "role": "AI & Data Science engineering student", "school": "EMSI 4IIR", "location": "Casablanca, Morocco", "headline": "I build ML-powered recruitment tools", "about": "Engineering student in Computer Engineering (Génie Informatique), specialising in AI & Data Science at EMSI. I build full-stack web applications with machine learning: semantic CV matching, REST APIs and clean React interfaces.", "availability": "Looking for an internship / PFE (end-of-studies internship)", "internship_length": "", "email": "errnasr@gmail.com", "linkedin": "https://www.linkedin.com/in/nasr-errifai-5ab6413ba/", "github": "https://github.com/Nasr-Errifai", "website": "https://nasr-errifai.github.io", "photo": "/assets/photo.png", "cv": "/assets/CV_Errifai_Nasr.pdf", "services": ["Machine Learning", "Semantic Search & Embeddings", "Prompt Engineering", "Data Analysis & SQL", "REST API Development", "Full-Stack Web (React)", "Database Design", "NoSQL", "Role-Based Access Control", "Responsive Design", "AI Integration", "Version Control & Deployment"], "languages": [{"name": "Arabic", "level": "Native"}, {"name": "French", "level": "Professional"}, {"name": "English", "level": "Professional"}], "sections": {"about": true, "projects": true, "hirelink": true, "skills": true, "education": true, "certificates": true, "contact": true}}'::jsonb)
on conflict (id) do update set data = excluded.data;

insert into public.projects (slug,title,featured,problem,description,tags,github,live,execute) values ('hirelink','HireLink',true,'Recruiters lose time reading CVs that do not match the job.','AI-assisted recruitment platform: CVs (PDF/DOCX) and job offers are converted to embeddings and compared by semantic similarity, with match explanations (acquired/missing skills, experience, education, location) and improvement advice. Candidate, recruiter and admin spaces with token authentication. Built alone over about one month as an end-of-third-year project.',array['React','TypeScript','Tailwind CSS','FastAPI','PostgreSQL','pgvector','Embeddings']::text[],'https://github.com/Nasr-Errifai/hirelink','','GitHub Codespaces + run commands in the repo README (needs Supabase + embeddings provider keys).') on conflict (slug) do nothing;
insert into public.projects (slug,title,featured,problem,description,tags,github,live,execute) values ('nexfit','NexFit',true,'People need training programs and progress tracking in one place.','Fitness platform with training programs, progress tracking and explainable recommendations. React/TypeScript frontend, FastAPI backend, Supabase PostgreSQL with Auth and Storage.',array['React','TypeScript','Tailwind CSS','FastAPI','Supabase']::text[],'https://github.com/Nasr-Errifai/NexFit','','GitHub Codespaces + run commands in the repo README.') on conflict (slug) do nothing;
insert into public.projects (slug,title,featured,problem,description,tags,github,live,execute) values ('eventsma','EventsMa',false,'Moroccan events need simple discovery and secure ticketing.','Event discovery and online ticketing platform (EMSI academic project): event and ticket management, online payment with Stripe, secure QR codes signed with HMAC and validated at entry, roles for client, organizer, agent and administrator, JWT authentication.',array['React','Vite','Tailwind CSS','Django REST','PostgreSQL','Stripe','JWT']::text[],'https://github.com/Nasr-Errifai/EventsMa','','Frontend runs in the browser via StackBlitz; full stack via Codespaces.') on conflict (slug) do nothing;
insert into public.projects (slug,title,featured,problem,description,tags,github,live,execute) values ('bazart','BazArt',false,'Moroccan artisans need an online shop to sell their products.','Marketplace for Moroccan artisans (academic project): catalogue by categories, product pages, cart and orders with delivery choice and status tracking, client space with registration and profile.',array['React','Django REST','React Router']::text[],'https://github.com/Nasr-Errifai/BazArt','','Full stack via GitHub Codespaces: Django backend, then React frontend (npm start).') on conflict (slug) do nothing;
insert into public.projects (slug,title,featured,problem,description,tags,github,live,execute) values ('portfolio','Portfolio',false,'A personal site to present projects, skills and certificates.','Previous personal portfolio built with React, Vite, Tailwind CSS and Framer Motion, with Supabase for content.',array['React','Vite','Tailwind CSS','Framer Motion','Supabase']::text[],'https://github.com/Nasr-Errifai/Portfolio','https://nasr-errifai.github.io','Runs in the browser via StackBlitz, or npm install && npm run dev.') on conflict (slug) do nothing;

insert into public.certificates (title,issuer,topic,verify_url) values ('Introduction to Machine Learning','Duke University','Machine Learning','');
insert into public.certificates (title,issuer,topic,verify_url) values ('Prompt Engineering for ChatGPT','Vanderbilt University','Generative AI','');
insert into public.certificates (title,issuer,topic,verify_url) values ('NoSQL systems','Universidad Nacional Autónoma de México','Databases','');
insert into public.certificates (title,issuer,topic,verify_url) values ('Mastering Advanced SQL Queries','Coursera','SQL','');
insert into public.certificates (title,issuer,topic,verify_url) values ('SQL in Action: Writing and Optimizing Queries','Coursera','SQL','');
insert into public.certificates (title,issuer,topic,verify_url) values ('Step Into SQL: From Zero to Querying Databases','Coursera','SQL','');
insert into public.certificates (title,issuer,topic,verify_url) values ('Introduction à la programmation orientée objet en C++','EPFL','Programming','');

insert into public.skills (category,name) values ('Languages','Python');
insert into public.skills (category,name) values ('Languages','TypeScript');
insert into public.skills (category,name) values ('Languages','JavaScript');
insert into public.skills (category,name) values ('Languages','SQL');
insert into public.skills (category,name) values ('Languages','PHP');
insert into public.skills (category,name) values ('Languages','Java');
insert into public.skills (category,name) values ('Languages','C++');
insert into public.skills (category,name) values ('AI & Data','Machine Learning');
insert into public.skills (category,name) values ('AI & Data','Embeddings / Semantic Search');
insert into public.skills (category,name) values ('AI & Data','Prompt Engineering');
insert into public.skills (category,name) values ('Back-End','FastAPI');
insert into public.skills (category,name) values ('Back-End','Django REST');
insert into public.skills (category,name) values ('Back-End','Laravel');
insert into public.skills (category,name) values ('Back-End','REST APIs');
insert into public.skills (category,name) values ('Back-End','JWT');
insert into public.skills (category,name) values ('Front-End','React');
insert into public.skills (category,name) values ('Front-End','Tailwind CSS');
insert into public.skills (category,name) values ('Front-End','Bootstrap');
insert into public.skills (category,name) values ('Front-End','HTML5');
insert into public.skills (category,name) values ('Front-End','CSS3');
insert into public.skills (category,name) values ('Databases','PostgreSQL');
insert into public.skills (category,name) values ('Databases','pgvector');
insert into public.skills (category,name) values ('Databases','Supabase');
insert into public.skills (category,name) values ('Databases','MongoDB');
insert into public.skills (category,name) values ('Databases','MySQL');
insert into public.skills (category,name) values ('Databases','SQL Server');
insert into public.skills (category,name) values ('Databases','Oracle');
insert into public.skills (category,name) values ('Databases','SQLite');
insert into public.skills (category,name) values ('Tools','Git');
insert into public.skills (category,name) values ('Tools','GitHub');
insert into public.skills (category,name) values ('Tools','GitLab');
insert into public.skills (category,name) values ('Tools','GitHub Actions');
insert into public.skills (category,name) values ('Tools','Linux');
insert into public.skills (category,name) values ('Tools','Figma');
insert into public.skills (category,name) values ('Tools','UML');
insert into public.skills (category,name) values ('Tools','pytest');

insert into public.education (period,title,school,description) values ('2025 – 2028','Computer Engineering (Génie Informatique) — AI & Data Science','EMSI, 4th year (4IIR)','Engineering cycle, specialisation in Artificial Intelligence and Data Science.');
insert into public.education (period,title,school,description) values ('2023 – 2025','Digital Development (Développement Digital) — Full Stack Web','ISTA Settat (OFPPT)','Specialised technician diploma in digital development, web full-stack option.');
insert into public.education (period,title,school,description) values ('2022','Baccalauréat Sciences Physiques','Lycée Khalid Ben Oualid','');

-- Dashboard ordering: stable starting order by id.
update public.projects p set sort_order = ranked.rn - 1
from (select id, row_number() over (order by id) as rn from public.projects) ranked
where p.id = ranked.id;
update public.certificates c set sort_order = ranked.rn - 1
from (select id, row_number() over (order by id) as rn from public.certificates) ranked
where c.id = ranked.id;

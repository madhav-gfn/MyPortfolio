import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { HiDownload, HiArrowRight, HiBriefcase } from 'react-icons/hi';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { RESUME_URL } from '../data/madhavKnowledge';
import { trackEvent } from '../utils/analytics';

const About = () => {
  const summary = "Computer Science undergraduate specializing in HCI and Gaming Technology at IIIT Nagpur. Passionate about building scalable distributed systems, AI-powered applications, and performant backends. Experienced with LLM orchestration, cloud infrastructure, and full-stack development.";

  const education = {
    degree: 'B.Tech in Computer Science and Engineering',
    institution: 'Indian Institute Of Information Technology, Nagpur',
    period: 'July 2023 – June 2027',
    gpa: '7.93',
    specialization: 'Human Computer Interaction & Gaming Technology',
    coursework: ['Data Structures & Algorithms', 'Operating Systems', 'Database Management Systems', 'OOP', 'Algorithm Design', 'Human Computer Interaction', 'Software Engineering', 'Computer Vision Techniques', 'Computer Graphics']
  };

  const skills = {
    'Languages': [
      { name: 'C++', level: 90 },
      { name: 'C', level: 85 },
      { name: 'Python', level: 85 },
      { name: 'JavaScript', level: 85 },
      { name: 'TypeScript', level: 85 },
      { name: 'C#', level: 60 }
    ],
    'Systems, Web & Backend': [
      { name: 'React', level: 88 },
      { name: 'Tailwind CSS', level: 88 },
      { name: 'Node.js', level: 85 },
      { name: 'Express.js', level: 85 },
      { name: 'Next.js', level: 80 },
      { name: 'Zustand', level: 78 },
      { name: 'FastAPI', level: 80 },
      { name: 'PostgreSQL', level: 85 },
      { name: 'Prisma', level: 80 },
      { name: 'MongoDB', level: 80 },
      { name: 'Redis', level: 75 },
      { name: 'RESTful APIs', level: 90 }
    ],
    'AI & LLM': [
      { name: 'LangGraph', level: 80 },
      { name: 'RAG (FAISS)', level: 80 },
      { name: 'Groq API', level: 85 },
      { name: 'LangChain', level: 75 },
      { name: 'HuggingFace', level: 70 }
    ],
    'Cloud & Infra': [
      { name: 'Google Cloud', level: 70 },
      { name: 'Oracle Cloud (OCI)', level: 75 },
      { name: 'Prometheus', level: 70 },
      { name: 'Grafana', level: 70 },
      { name: 'VirtualBox', level: 65 }
    ],
    'Dev Tools': [
      { name: 'Git / GitHub', level: 90 },
      { name: 'Postman', level: 85 },
      { name: 'Jira', level: 75 },
      { name: 'Agile/Scrum', level: 80 }
    ]
  };

  const projects = [
    {
      title: 'TeacherJi: AI Learning Platform',
      period: 'April 2026',
      description: 'Orchestrated a 3-agent tutoring system with a FAISS-backed retrieval pipeline over NCERT textbooks, requiring precise state management among distributed agents to eliminate LLM hallucination. Engineered a 3-step learning lifecycle (concept delivery, quiz generation, adaptive feedback) with data integrity spanning PostgreSQL profiles and Redis session state.',
      tech: ['FastAPI', 'React', 'LangGraph', 'Groq', 'FAISS', 'PostgreSQL', 'Redis'],
      highlights: ['3-agent LangGraph orchestration', 'Sub-200ms inference with Groq (OpenAI OSS 120B)', 'Adaptive feedback loops', 'Deployed on Render & Vercel']
    },
    {
      title: 'RAG-Powered Local Code Review Engine',
      period: 'July 2026',
      description: 'Built a fully local RAG pipeline: Tree-sitter parses code into function/class-level units, a Qwen2.5-Coder ONNX model embeds them, and a FAISS HNSW index retrieves relevant context with content-hash incremental re-indexing. Enforced grammar-constrained decoding (GBNF) at the sampling layer to guarantee structurally valid JSON, powering a deterministic severity-scoring engine.',
      tech: ['C++20', 'ONNX', 'FAISS', 'llama.cpp', 'Tree-sitter', 'SQLite'],
      highlights: ['Function/class-level RAG over code', 'GBNF grammar-constrained JSON output', 'Incremental content-hash re-indexing', 'Persistent-model daemon with cached KV state']
    },
    {
      title: 'AI-Native CRM with Campaign Automation',
      period: 'June 2026',
      description: 'Designed a 6-model PostgreSQL schema with Prisma ORM; constructed a chunked dispatch pipeline (50 msg/batch, Promise.allSettled) and a serializable webhook processor with status-rank guards against out-of-order events. Integrated Google Gemini 2.0 Flash across NL-to-filter segmentation, a RAG Campaign Copilot, and a post-campaign insight engine.',
      tech: ['TypeScript', 'Node.js', 'PostgreSQL', 'Prisma', 'Next.js 16', 'Google Gemini 2.0'],
      highlights: ['15+ REST endpoints', 'Chunked dispatch + webhook status guards', 'SENT → DELIVERED → OPENED → CLICKED funnels', 'Cron scheduler & channel-simulator microservice']
    },
    {
      title: 'JSON-Driven Educational Game Engine Platform',
      period: 'Jan 2025 – Present',
      description: 'Architected a zero-code game engine for students with Zod-validated JSON configs, enabling 12+ game types through pluggable renderers without modifying engine core. Added an AI generation pipeline that turns prompts into valid configs auto-validated against 8+ schema constraints.',
      tech: ['TypeScript', 'React', 'Express', 'SQLite', 'Zod'],
      highlights: ['12+ game types via JSON config', '1000+ submissions/second', 'AI generation pipeline', '3-tier leaderboard over SQLite WAL']
    }
  ];

  const experience = [
    {
      role: 'Freelance Full Stack Development – Product Engineering',
      company: 'Henwic Biomedics',
      location: 'Remote / India',
      period: 'May 2026 – June 2026',
      points: [
        'Developed an interactive biomedical product marketing website with React, TypeScript, and WebGL shaders.',
        'Implemented scroll animations, particle effects, and lead-capture integration with EmailJS and Google Analytics.'
      ]
    }
  ];

  const achievements = [
    { title: '1st Place / 20+ teams', event: 'TECHNEX\'25 Game Jam', org: 'IIT BHU (2025)', detail: 'Deception-driven tower defense' },
    { title: '1st Prize / 30+ teams', event: 'Tantarfiesta\'25 Designathon', org: 'Designathon', detail: 'Non-linear, emotion based journaling app design' },
    { title: '3rd Runner-Up', event: 'Exergy Case Study Challenge', org: 'IIT Kanpur (2025)', detail: 'Case study competition' }
  ];

  const certifications = [
    { name: 'Oracle Cloud Infrastructure 2025 Certified Foundations Associate', issuer: 'Oracle • Nov 2025', link: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=02AA11BCE15CE27577B203DF581341C6CA5E2A94D689CD2752ECF51512BE3034' },
    { name: 'Fundamentals of Accelerated Computing with CUDA Python', issuer: 'NVIDIA • April 2026', link: null },
    { name: 'Complete Generative AI Course with LangChain and HuggingFace', issuer: 'Udemy • Jan–April 2026', link: null }
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen pt-20 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto py-12">
        {/* Hero Section */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-20"
        >
          <div className="relative">
            <span className="inline-flex items-center gap-2 mb-5 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-medium tracking-wide">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Available for opportunities
            </span>
            <h1 className="text-5xl md:text-7xl font-display font-bold mb-6">
              <span className="text-white">Madhav</span>
              <span className="text-red-500"> Mishra</span>
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl leading-relaxed">{summary}</p>

            {/* Call-to-action row — makes the resume & contact easy to reach */}
            <div className="flex flex-wrap items-center gap-4 mt-8">
              <a
                href={RESUME_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('resume_view_click', { source: 'about' })}
                className="cursor-target group inline-flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-all duration-300 hover:shadow-glow-lg"
              >
                <HiDownload className="w-5 h-5 transition-transform group-hover:translate-y-0.5" />
                View Résumé
              </a>
              <Link
                to="/contact"
                className="cursor-target group inline-flex items-center gap-2 px-6 py-3 border border-white/20 hover:border-red-500/50 text-white font-medium rounded-xl transition-all duration-300"
              >
                Get in Touch
                <HiArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <div className="flex items-center gap-3 sm:ml-2">
                <a
                  href="https://github.com/madhav-gfn"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  onClick={() => trackEvent('social_link_click', { platform: 'GitHub', location: 'about' })}
                  className="cursor-target w-11 h-11 flex items-center justify-center rounded-xl border border-white/20 text-gray-400 hover:text-red-500 hover:border-red-500 transition-all duration-200"
                >
                  <FaGithub className="w-5 h-5" />
                </a>
                <a
                  href="https://linkedin.com/in/madhav-gfn"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  onClick={() => trackEvent('social_link_click', { platform: 'LinkedIn', location: 'about' })}
                  className="cursor-target w-11 h-11 flex items-center justify-center rounded-xl border border-white/20 text-gray-400 hover:text-red-500 hover:border-red-500 transition-all duration-200"
                >
                  <FaLinkedin className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Education & Quick Stats */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-20"
        >
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-dark-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-8 hover:shadow-glow-lg transition-all duration-300">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">{education.degree}</h3>
                  <p className="text-red-500 font-medium text-lg">{education.institution}</p>
                  <p className="text-gray-400 text-sm mt-1">{education.period}</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-red-500">{education.gpa}</div>
                  <div className="text-xs text-gray-400">GPA</div>
                </div>
              </div>
              <div className="mb-4">
                <span className="inline-block bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-1 rounded-full text-sm">
                  {education.specialization}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {education.coursework.map((course, idx) => (
                  <span key={idx} className="text-xs bg-dark-700/50 text-gray-300 px-3 py-1 rounded-lg">
                    {course}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {[
                { label: 'Projects', value: '15+' },
                { label: 'Technologies', value: '20+' },
                { label: 'Achievements', value: '3' }
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 + idx * 0.1 }}
                  className="bg-dark-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-6 hover:shadow-glow-lg transition-all duration-300"
                >
                  <div className="text-4xl font-bold text-red-500 mb-1">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Experience */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="mb-20"
        >
          <h2 className="text-3xl font-display font-bold mb-8">Experience</h2>
          <div className="space-y-6">
            {experience.map((exp, idx) => (
              <motion.div
                key={idx}
                initial={{ x: -30, opacity: 0 }}
                whileInView={{ x: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="relative bg-dark-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-8 pl-10 hover:shadow-glow-lg transition-all duration-300"
              >
                {/* Accent bar */}
                <span className="absolute left-0 top-6 bottom-6 w-1 rounded-full bg-red-500" />
                <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-4 gap-2">
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <HiBriefcase className="text-red-500 w-5 h-5" />
                      {exp.role}
                    </h3>
                    <p className="text-red-500 font-medium mt-1">{exp.company}</p>
                  </div>
                  <div className="md:text-right">
                    <span className="text-xs text-gray-400 bg-dark-700/50 px-3 py-1 rounded-full">{exp.period}</span>
                    <p className="text-gray-500 text-xs mt-2">{exp.location}</p>
                  </div>
                </div>
                <ul className="space-y-2">
                  {exp.points.map((point, i) => (
                    <li key={i} className="flex items-start gap-3 text-gray-300 text-sm leading-relaxed">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-2 flex-shrink-0" />
                      {point}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Skills Grid */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-20"
        >
          <h2 className="text-3xl font-display font-bold mb-8">Technical Arsenal</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(skills).map(([category, techs], idx) => (
              <motion.div
                key={category}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                className="bg-dark-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-6 hover:shadow-glow-lg transition-all duration-300"
              >
                <h3 className="text-lg font-semibold mb-4 text-red-500">{category}</h3>
                <div className="space-y-3">
                  {techs.map((tech) => (
                    <div key={tech.name}>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-gray-300">{tech.name}</span>
                        <span className="text-xs text-gray-500">{tech.level}%</span>
                      </div>
                      <div className="w-full bg-dark-700 rounded-full h-1.5">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${tech.level}%` }}
                          transition={{ delay: 0.5 + idx * 0.1, duration: 0.8 }}
                          className="h-1.5 rounded-full bg-red-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Featured Projects */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-20"
        >
          <h2 className="text-3xl font-display font-bold mb-8">Featured Projects</h2>
          <div className="space-y-6">
            {projects.map((project, idx) => (
              <motion.div
                key={idx}
                initial={{ x: idx % 2 === 0 ? -50 : 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.4 + idx * 0.1 }}
                className="bg-dark-800/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-6 hover:shadow-glow-lg transition-all duration-300"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-1">{project.title}</h3>
                    <p className="text-gray-400 text-sm">{project.description}</p>
                  </div>
                  <span className="text-xs text-gray-500 bg-dark-700/50 px-3 py-1 rounded-full mt-2 md:mt-0 self-start">
                    {project.period}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {project.tech.map((t, i) => (
                    <span key={i} className="text-xs bg-red-500/10 text-red-400 px-2 py-1 rounded border border-red-500/30">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  {project.highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-1 h-1 bg-red-500 rounded-full"></div>
                      <span className="text-xs text-gray-400">{h}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Achievements & Certifications */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mb-20"
        >
          <div className="grid lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-3xl font-display font-bold mb-8">Achievements</h2>
              <div className="space-y-4">
                {achievements.map((ach, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.5 + idx * 0.1 }}
                    className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-5 hover:shadow-glow-lg transition-all duration-300"
                  >
                    <div className="flex items-start gap-4">
                      <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-1 text-red-500 font-bold text-sm whitespace-nowrap">
                        {ach.title}
                      </div>
                      <div>
                        <h4 className="text-white font-semibold text-sm mb-1">{ach.event}</h4>
                        <p className="text-gray-400 text-xs">{ach.org} • {ach.detail}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-3xl font-display font-bold mb-8">Certifications</h2>
              <div className="space-y-4">
                {certifications.map((cert, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.5 + idx * 0.1 }}
                    className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-5 hover:shadow-glow-lg transition-all duration-300"
                  >
                    <h4 className="text-white font-semibold text-sm mb-2">{cert.name}</h4>
                    <p className="text-gray-400 text-xs mb-2">{cert.issuer}</p>
                    {cert.link ? (
                      <a
                        href={cert.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('certification_click', { name: cert.name })}
                        className="text-red-500 text-xs hover:text-red-400 transition-colors"
                      >
                        View Credential →
                      </a>
                    ) : cert.id ? (
                      <span className="text-gray-500 text-xs">ID: {cert.id}</span>
                    ) : null}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Interests Footer */}
        <motion.section
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center"
        >
          <h2 className="text-2xl font-display font-bold mb-6">Areas of Interest</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {['Software Development', 'Scalable Systems', 'HCI', 'AI/LLM Engineering', 'Performance Optimization'].map((interest, idx) => (
              <motion.span
                key={idx}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.6 + idx * 0.1 }}
                className="px-5 py-2 bg-dark-800/50 border border-red-500/30 rounded-full text-sm text-gray-300 hover:bg-red-500/10 hover:text-red-400 transition-all duration-300"
              >
                {interest}
              </motion.span>
            ))}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
};

export default About;

// Single source of truth for the terminal and the page. Source: academic.peterkam.top
export const profile = {
  name: "Peter Kam",
  fullName: "Cheng Jin (金诚)",
  headline: "Foundation models and clinical AI for pathology.",
  role: "Ph.D. candidate in Computer Science and Engineering at HKUST",
  lab: "SMARTX Lab, supervised by Dr. Hao Chen",
  email: "petergamsing@gmail.com",
  academic: "https://academic.peterkam.top/",
  blog: "https://blog.peterkam.top/",
  repo: "https://github.com/MrPeterJin/terminal-landing-page",
};

export const education = [
  {
    title: "Ph.D. in Computer Science and Engineering",
    desc: "The Hong Kong University of Science and Technology | 2022 - Present",
  },
  {
    title: "B.Sc (Hons) in Optoelectronic Science and Engineering",
    desc: "University of Electronic Science and Technology of China | 2018 - 2022",
  },
];

export const socials = [
  { id: 1, title: "GitHub", url: "https://github.com/MrPeterJin" },
  { id: 2, title: "LinkedIn", url: "https://www.linkedin.com/in/cjinag/" },
  { id: 3, title: "Instagram", url: "https://www.instagram.com/petergamsing/" },
  {
    id: 4,
    title: "Scholar",
    url: "https://scholar.google.com/citations?user=DFMxV_oAAAAJ",
  },
];

export type Project = {
  id: number;
  slug: string;
  title: string;
  kind: "Platform" | "Research" | "Collaboration";
  venue: string;
  desc: string;
  links: { label: string; url: string }[];
};

const paper = (file: string) => ({
  label: "Paper",
  url: `https://academic.peterkam.top/files/thesis/${file}`,
});
const code = (repo: string) => ({
  label: "Code",
  url: `https://github.com/${repo}`,
});
const arxiv = (id: string) => ({
  label: "Paper",
  url: `https://arxiv.org/abs/${id}`,
});
const site = (url: string) => ({ label: "Visit", url });

export const projects: Project[] = [
  {
    id: 1,
    slug: "pathlab",
    title: "PathLab",
    kind: "Platform",
    venue: "pathlab.cse.ust.hk · arXiv:2606.20677",
    desc: "A workspace for computational pathology research: whole-slide exploration, dataset organization and AI-assisted experimentation. Its research agent connects questions with experiment planning, execution and evidence-linked reports.",
    links: [site("https://pathlab.cse.ust.hk/"), arxiv("2606.20677")],
  },
  {
    id: 2,
    slug: "smartcyto",
    title: "SmartCyto",
    kind: "Platform",
    venue: "smartcyto.top",
    desc: "A web platform for AI-assisted cytology screening: whole-slide image management, analysis workflows and task tracking in one workspace.",
    links: [site("https://smartcyto.top/")],
  },
  {
    id: 3,
    slug: "smartpath",
    title: "SmartPath",
    kind: "Platform",
    venue: "smartpathology.top",
    desc: "Foundation-model pathology analysis in one web workflow: slide management, AI inference, visualization and structured reporting.",
    links: [site("https://smartpathology.top/")],
  },
  {
    id: 4,
    slug: "deepplaque",
    title: "DeepPlaque",
    kind: "Research",
    venue: "EMBO Molecular Medicine · 2026 · cover",
    desc: "A scalable multimodal platform for Aβ pathology and cell analysis in Alzheimer's disease. Co-first author.",
    links: [
      paper("EMBO_MolMed_DeepPlaque.pdf"),
      code("ChengJin-git/DeepPlaque"),
    ],
  },
  {
    id: 5,
    slug: "pathlupi",
    title: "PathLUPI",
    kind: "Research",
    venue: "Nature Communications · 2026",
    desc: "Genome-anchored foundation model embeddings improve molecular prediction from histology. Genomics guides training; inference needs only the slide.",
    links: [paper("NC_PathLUPI.pdf"), code("ChengJin-git/PathLUPI")],
  },
  {
    id: 6,
    slug: "smart-ccs",
    title: "Smart-CCS",
    kind: "Research",
    venue: "arXiv preprint · 2025",
    desc: "Generalizable cervical cancer screening via large-scale pretraining and test-time adaptation. Co-first author.",
    links: [paper("Arxiv_Smart-CCS.pdf"), code("hjiangaz/Smart-CCS")],
  },
  {
    id: 7,
    slug: "pathology-reasoning",
    title: "Efficient Pathology Reasoning",
    kind: "Research",
    venue: "arXiv:2505.15687 · 2025",
    desc: "Discovering pathology rationale and token allocation for efficient multimodal pathology reasoning. Co-first author.",
    links: [arxiv("2505.15687")],
  },
  {
    id: 8,
    slug: "label-efficient",
    title: "Learning with Less Supervision",
    kind: "Research",
    venue: "Medical Image Analysis · 2026",
    desc: "A survey of label-efficient learning for medical image analysis.",
    links: [paper("MIA_Survey.pdf")],
  },
  {
    id: 9,
    slug: "hmil",
    title: "HMIL",
    kind: "Research",
    venue: "IEEE TMI · 2024",
    desc: "Hierarchical multi-instance learning for fine-grained whole slide image classification.",
    links: [paper("IEEE_TMI_HMIL.pdf"), code("ChengJin-git/HMIL")],
  },
  {
    id: 10,
    slug: "lppn",
    title: "LPPN",
    kind: "Research",
    venue: "Information Fusion · 2022",
    desc: "Laplacian pyramid networks for multispectral pansharpening.",
    links: [paper("IF_LPPN.pdf"), code("ChengJin-git/LPPN")],
  },
  {
    id: 11,
    slug: "mstar",
    title: "mSTAR",
    kind: "Collaboration",
    venue: "Nature Communications · 2025",
    desc: "A multimodal knowledge-enhanced whole-slide pathology foundation model.",
    links: [paper("NC_mSTAR.pdf"), code("Innse/mSTAR")],
  },
  {
    id: 12,
    slug: "gpfm",
    title: "GPFM",
    kind: "Collaboration",
    venue: "Nature Biomedical Engineering · 2025",
    desc: "Towards a generalizable pathology foundation model via unified knowledge distillation.",
    links: [paper("NBME_GPFM.pdf"), code("birkhoffkiki/GPFM")],
  },
  {
    id: 13,
    slug: "gamegen-x",
    title: "GameGen-X",
    kind: "Collaboration",
    venue: "ICLR · 2025",
    desc: "Interactive open-world game video generation.",
    links: [paper("ICLR2025_GameGen-X.pdf"), code("GameGen-X/GameGen-X")],
  },
  {
    id: 14,
    slug: "pathbench",
    title: "PathBench",
    kind: "Collaboration",
    venue: "arXiv preprint · 2025",
    desc: "A comprehensive comparison benchmark for pathology foundation models towards precision oncology.",
    links: [paper("Arxiv_PathBench.pdf"), code("birkhoffkiki/PathBench")],
  },
  {
    id: 15,
    slug: "trip",
    title: "TRIP",
    kind: "Collaboration",
    venue: "eClinicalMedicine · 2025",
    desc: "An AI system for triple-negative breast cancer identification and prognosis prediction: a multicentre retrospective study.",
    links: [paper("eClinicalMedicine_TRIP.pdf"), code("moothes/TRIP")],
  },
  {
    id: 16,
    slug: "fusionnet",
    title: "FusionNet",
    kind: "Collaboration",
    venue: "IEEE TGRS · 2020 · ESI Highly Cited",
    desc: "Detail injection-based deep convolutional neural networks for pansharpening.",
    links: [paper("IEEE_TGRS_Fusionnet.pdf"), code("liangjiandeng/FusionNet")],
  },
];

// Recent public posts from blog.peterkam.top, newest first.
// Restricted-access posts are deliberately left out.
const post = (
  slug: string,
  date: string,
  category: string,
  title: string,
  desc: string
) => ({
  slug,
  date,
  category,
  title,
  desc,
  url: `${profile.blog}article/${slug}`,
});

export const posts = [
  post(
    "vp-sp-log",
    "2026-08-29",
    "Research",
    "Logs for Virtual Profiling Studies in Spatial Proteomics",
    "A research outline of computational methods in spatial proteomics."
  ),
  post(
    "graduation-feeling-I",
    "2026-02-19",
    "Life",
    "毕业札记 - I：混乱，安全感与潮涨潮落",
    "稀里糊涂的就要毕业了？"
  ),
  post(
    "thoughts-of-platform-design",
    "2026-01-31",
    "Engineering",
    "（类）WSI 平台的设计感想",
    "一些设计平台的感想（大概吧）。"
  ),
  post("review-2025", "2025-12-27", "Life", "2025 年终总结", "一篇年终总结。"),
  post(
    "year-three-in-ust",
    "2025-06-20",
    "Life",
    "科大第三年",
    "事情起转变的一年。"
  ),
  post(
    "fm-ccs-log",
    "2024-12-31",
    "Research",
    "Logs for FM-powered Large-scale Cervical Cancer Screening",
    "Notes on large-scale cytology cancer screening."
  ),
  post(
    "multi-modal-distillation-guide",
    "2024-12-23",
    "Research",
    "Logs for Cross-modal Distillation under the LUPI Paradigm",
    "Learning using privileged information on whole-slide images."
  ),
];

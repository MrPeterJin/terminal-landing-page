// Public-domain (CC0) micrographs by Mikael Häggström, M.D., via Wikimedia
// Commons. They illustrate the scanner; they are not research data.
export const slides = [
  {
    file: "he-endometrium",
    stain: "H&E",
    label: "H&E",
    type: "Histology",
    about:
      "Haematoxylin colours cell nuclei purple and eosin colours the rest pink: the everyday stain of pathology.",
    name: "Endometrial adenocarcinoma",
    source:
      "Histopathology_of_endometrial_adenocarcinoma,_endometrioid_type.jpg",
  },
  {
    file: "pap-cervical",
    stain: "Pap",
    label: "Pap",
    type: "Cytology",
    about:
      "The Papanicolaou stain, used in cervical screening, shows cells one by one rather than as a slice of tissue.",
    name: "Cervical squamous metaplasia",
    source: "Cytology_of_squamous_metaplasia.jpg",
  },
  {
    file: "he-prostate",
    stain: "H&E",
    label: "H&E",
    type: "Histology",
    about:
      "Haematoxylin colours cell nuclei purple and eosin colours the rest pink: the everyday stain of pathology.",
    name: "Prostate adenocarcinoma",
    source:
      "Histopathology_of_prostate_adenocarcinoma_involving_adipose_tissue.jpg",
  },
  {
    file: "pap-endocervical",
    stain: "Pap",
    label: "Pap",
    type: "Cytology",
    about:
      "The Papanicolaou stain, used in cervical screening, shows cells one by one rather than as a slice of tissue.",
    name: "Endocervical cells",
    source: "Endocervical_cells_on_Pap_test.jpg",
  },
  {
    file: "ihc-cd10-tonsil",
    stain: "IHC CD10",
    label: "CD10",
    type: "Histology",
    about:
      "Immunohistochemistry uses an antibody to colour a single protein brown, here CD10, so particular cells stand out.",
    name: "CD10 in normal tonsil",
    source: "Immunohistochemistry_of_CD10_in_normal_tonsil.jpg",
  },
];

/** marked DEMO so it never reads as a real accession number */
export const slideId = (index: number) => `DEMO-0${index + 1}`;
export const slideImage = (file: string) => `/slides/${file}.jpg`;
export const slideSource = (source: string) =>
  `https://commons.wikimedia.org/wiki/File:${source}`;

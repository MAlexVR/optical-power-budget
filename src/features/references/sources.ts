export const sources = [
  {
    id: 'handbook',
    apaDate: '2021',
    apaNote: '9th ed.',
    author: 'FTTH Council Europe',
    year: '2021',
    title: 'FTTH handbook',
    version: '9th edition',
    locator: 'Impreso pp. 62–63, splitters y presupuestos de pérdida',
    url: 'https://www.ftthcouncil.eu/resources/publications',
    kind: 'Manual técnico; original local en docs',
  },
  {
    id: 'g9841',
    apaDate: '2008',
    apaNote: 'ITU-T Recommendation G.984.1',
    author: 'International Telecommunication Union',
    year: '2008',
    title: 'Gigabit-capable passive optical networks (GPON): General characteristics',
    version: 'ITU-T G.984.1 (03/2008)',
    locator: 'Arquitectura general y servicios',
    url: 'https://www.itu.int/rec/T-REC-G.984.1-200803-I/en',
    kind: 'Recomendación',
  },
  {
    id: 'g9842',
    apaDate: '2019',
    apaNote: 'ITU-T Recommendation G.984.2',
    author: 'International Telecommunication Union',
    year: '2019',
    title:
      'Gigabit-capable passive optical networks (GPON): Physical media dependent (PMD) layer specification',
    version: 'ITU-T G.984.2 (08/2019)',
    locator: 'Anexo A, Tablas A.1–A.2, p. 27; Apéndice V, Tabla V.3, p. 39',
    url: 'https://www.itu.int/rec/T-REC-G.984.2-201908-I/en',
    kind: 'B+ anexo normativo; C+ apéndice de práctica industrial no integral',
  },
  {
    id: 'g652',
    apaDate: '2024b',
    apaNote: 'ITU-T Recommendation G.652',
    author: 'International Telecommunication Union',
    year: '2024',
    title: 'Characteristics of a single-mode optical fibre and cable',
    version: 'ITU-T G.652 (08/2024)',
    locator:
      'Edición vigente verificada en el catálogo oficial; no se infieren atenuaciones por defecto',
    url: 'https://www.itu.int/rec/T-REC-G.652/en',
    kind: 'Catálogo de recomendaciones',
  },
  {
    id: 'g657',
    apaDate: '2024a',
    apaNote: 'ITU-T Recommendation G.657',
    author: 'International Telecommunication Union',
    year: '2024',
    title: 'Characteristics of a bending-loss insensitive single-mode optical fibre and cable',
    version: 'ITU-T G.657 (08/2024)',
    locator:
      'Edición vigente verificada en el catálogo oficial; el comportamiento a la curvatura depende de la categoría de fibra',
    url: 'https://www.itu.int/rec/T-REC-G.657/en',
    kind: 'Catálogo de recomendaciones',
  },
  {
    id: 'corning',
    apaDate: 's. f.',
    apaNote: 'Product specification CRR-1060-AEN',
    author: 'Corning Optical Communications',
    year: 's. f.',
    title: 'PLC optical splitters',
    version: 'CRR-1060-AEN',
    locator:
      'Tabla de especificaciones PLC: pérdidas de inserción 1×4, 1×8, 1×16, 1×32 de 7,2; 10,5; 13,8; 17,1 dB',
    url: 'https://www.corning.com/catalog/coc/documents/product-specifications/CRR-1060-AEN.pdf',
    kind: 'Referencia específica de fabricante, no valor por defecto',
  },
  {
    id: 'cisco',
    apaDate: '2005, April 20',
    apaNote: '',
    author: 'Cisco',
    year: '2005',
    title: 'Introduction to optical fibers, dB, attenuation and measurements',
    version: 'April 20',
    locator: 'Optical Power; Calculate a Power Budget',
    url: 'https://www.cisco.com/c/en/us/support/docs/optical/synchronous-digital-hierarchy-sdh/29000-db-29000.html',
    kind: 'Definiciones de dB y presupuesto de potencia',
  },
] as const;

type Source = (typeof sources)[number];

/** APA 7 parts for one reference: author, date, title, descriptor in parentheses and URL. */
export const apaParts = (source: Source) => ({
  author: source.author,
  date: source.apaDate,
  title: source.title,
  note: source.apaNote,
  url: source.url,
});

/** Reference list in APA order: alphabetical by author, then date, then title. */
export const apaSources = [...sources].sort(
  (a, b) =>
    a.author.localeCompare(b.author, 'en') ||
    a.apaDate.localeCompare(b.apaDate, 'en') ||
    a.title.localeCompare(b.title, 'en'),
);

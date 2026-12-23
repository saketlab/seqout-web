import {
  faqItems,
  SEQOUT_BIBTEX,
  updateFrequencyAnswer,
} from "@/app/faq/faq-items";
import { CodeBlock } from "@/components/api-docs-client";
import SearchBar from "@/components/search-bar";
import SectionAnchor from "@/components/section-anchor";
import { LAST_INDEX_REFRESH, SERVER_API_BASE } from "@/utils/constants";
import { escapeHtmlJson } from "@/utils/json";
import type { LastUpdated } from "@/utils/types";
import { Flex, Grid, Heading, Link, Separator, Text } from "@radix-ui/themes";
import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "About and FAQ",
  description:
    "Learn about seqout - a fast exploration tool for GEO, SRA, ENA, DRA, GEA, GSA & ArrayExpress datasets. Frequently asked questions about data sources, features, and usage.",
  alternates: {
    canonical: "https://seqout.org/faq",
  },
};

const buildFaqJsonLd = (items: typeof faqItems) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
});

const FAQ_LINK_MAP: Record<string, { text: string; href: string }[]> = {
  api: [{ text: "API Reference", href: "/api-docs" }],
  mcp: [{ text: "MCP page", href: "/mcp" }],
  cite: [
    {
      text: "Assembling harmonised and read-verified cohorts across public sequencing archives",
      href: "https://www.biorxiv.org/content/early/2026/12/22/2026.12.18.775314",
    },
  ],
  "open-source": [
    {
      text: "github.com/saketlab/seqout",
      href: "https://github.com/saketlab/seqout",
    },
  ],
  "accession-map": [{ text: "Map page", href: "/map" }],
};

const ATTRIBUTION_SOURCES = [
  {
    name: "NCBI GEO",
    description: "Gene Expression Omnibus",
    url: "https://www.ncbi.nlm.nih.gov/geo/",
    label: "ncbi.nlm.nih.gov/geo",
  },
  {
    name: "NCBI SRA",
    description: "Sequence Read Archive",
    url: "https://www.ncbi.nlm.nih.gov/sra",
    label: "ncbi.nlm.nih.gov/sra",
  },
  {
    name: "EMBL-EBI ENA",
    description: "European Nucleotide Archive",
    url: "https://www.ebi.ac.uk/ena/browser/home",
    label: "ebi.ac.uk/ena",
  },
  {
    name: "EMBL-EBI ArrayExpress",
    description: "Functional Genomics Data",
    url: "https://www.ebi.ac.uk/biostudies/arrayexpress",
    label: "ebi.ac.uk/arrayexpress",
  },
  {
    name: "CNCB-NGDC GSA",
    description: "Genome Sequence Archive",
    url: "https://ngdc.cncb.ac.cn/gsa/",
    label: "ngdc.cncb.ac.cn/gsa",
  },
  {
    name: "DRA",
    description: "DDBJ Sequence Read Archive",
    url: "https://www.ddbj.nig.ac.jp/dra/",
    label: "ddbj.nig.ac.jp/dra",
  },
  {
    name: "GEA",
    description: "DDBJ Genomic Expression Archive",
    url: "https://www.ddbj.nig.ac.jp/gea/",
    label: "ddbj.nig.ac.jp/gea",
  },
];

const features = [
  {
    title: "Unified search",
    description:
      "Full-text search across GEO, SRA, ENA, DRA, GEA, GSA & ArrayExpress with filters for organism, journal, country, library strategy, instrument model, and time range.",
    href: "/search?q=CRISPR+screen",
  },
  {
    title: "Project detail pages",
    description:
      "Consolidated experiment and sample tables, CSV/metadata export, cross-reference lookup, and BibTeX citations.",
    href: "/p/GSE196830",
  },
  {
    title: "Enriched metadata",
    description:
      "SLM-extracted structured fields (tissue, cell type, disease, sex, age) from free-text sample descriptions.",
    href: "/p/GSE196830#enriched",
  },
  {
    title: "Similarity graph",
    description:
      "Interactive 3D force-directed graph of related projects based on precomputed metadata embeddings.",
    href: "/p/GSE196830#similar",
  },
  {
    title: "Download scripts",
    description:
      "Bash scripts for downloading FASTQ, SRA, or supplementary files via NCBI, AWS S3, or Google Cloud.",
    href: "/p/SRP116528#fastq",
  },
  {
    title: "2D accession map",
    description:
      "Explore ~1M datasets in a 2D similarity embedding. Filter by country and click to navigate to projects.",
    href: "/map",
  },
  {
    title: "Statistics dashboard",
    description:
      "Database growth over time, organism trends, source distribution, and a global contributions map.",
    href: "/stats",
  },
  {
    title: "REST API",
    description:
      "Free, no-auth JSON API with search, project lookup, download links, statistics, and bulk endpoints.",
    href: "/api-docs",
  },
  {
    title: "MCP Server",
    description:
      "Model Context Protocol server so LLM clients like Claude Desktop can search datasets through chat.",
    href: "/mcp",
  },
];

function renderTextWithLinks(
  text: string,
  links: { text: string; href: string }[],
): (string | ReactNode)[] {
  const parts: (string | ReactNode)[] = [];
  let remaining = text;
  for (const link of links) {
    const idx = remaining.indexOf(link.text);
    if (idx >= 0) {
      parts.push(remaining.slice(0, idx));
      parts.push(
        <Link
          key={link.href}
          href={link.href}
          target={link.href.startsWith("http") ? "_blank" : undefined}
          rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
        >
          {link.text}
        </Link>,
      );
      remaining = remaining.slice(idx + link.text.length);
    }
  }
  parts.push(remaining);
  return parts;
}

function FaqItem({
  id,
  question,
  answer,
}: {
  id: string;
  question: string;
  answer: string;
}) {
  const links = FAQ_LINK_MAP[id];

  return (
    <Flex direction="column" gap="3" id={id}>
      <Flex align="center" gap="2">
        <Heading as="h3" size={{ initial: "4", md: "5" }} weight="medium">
          {question}
        </Heading>
        <SectionAnchor id={id} />
      </Flex>
      <Text
        size={{ initial: "2", md: "3" }}
        style={{ color: "var(--gray-11)" }}
      >
        {links ? renderTextWithLinks(answer, links) : answer}
      </Text>
      {id === "cite" && <CodeBlock code={SEQOUT_BIBTEX} />}
    </Flex>
  );
}

export const revalidate = 604800;

async function getLastRefresh(): Promise<string> {
  try {
    const res = await fetch(`${SERVER_API_BASE}/stats/last-updated`, {
      next: { revalidate },
    });
    if (!res.ok) return LAST_INDEX_REFRESH;
    const { last_updated } = (await res.json()) as LastUpdated;
    if (!last_updated) return LAST_INDEX_REFRESH;
    return new Date(last_updated).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return LAST_INDEX_REFRESH;
  }
}

export default async function FAQ() {
  const lastRefresh = await getLastRefresh();
  const items = faqItems.map((item) =>
    item.id === "update-frequency"
      ? { ...item, answer: updateFrequencyAnswer(lastRefresh) }
      : item,
  );
  return (
    <>
      <script type="application/ld+json">
        {escapeHtmlJson(buildFaqJsonLd(items))}
      </script>
      <SearchBar />
      <Flex
        gap="4"
        py={{ initial: "4", md: "4" }}
        px={{ initial: "4", md: "0" }}
        ml={{ initial: "0", md: "13rem" }}
        mr={{ initial: "0", md: "16rem" }}
        direction="column"
      >
        <Flex align="center" gap="2" id="about">
          <Heading as="h1" size={{ initial: "6", md: "8" }} weight="bold">
            About
          </Heading>
          <SectionAnchor id="about" />
        </Flex>

        <Text size={{ initial: "2", md: "3" }}>
          <Link href="https://seqout.org" weight="bold">
            seqout
          </Link>{" "}
          searches public sequencing datasets from{" "}
          <Link href="https://www.ncbi.nlm.nih.gov/geo/">GEO</Link>,{" "}
          <Link href="https://www.ncbi.nlm.nih.gov/sra">SRA</Link>,{" "}
          <Link href="https://www.ebi.ac.uk/ena/browser/home">ENA</Link>,{" "}
          <Link href="https://www.ebi.ac.uk/biostudies/arrayexpress">
            ArrayExpress
          </Link>
          , and <Link href="https://ngdc.cncb.ac.cn/gsa/">GSA</Link>. It indexes
          over{" "}
          <Link href="/stats">1 million projects and 40 million samples</Link>{" "}
          with relevance-ranked search, consolidated experiment and sample
          tables, enriched annotations, similarity graphs, and download scripts.
        </Text>

        <Separator size="4" />

        <Flex align="center" gap="2" id="features">
          <Heading as="h2" size={{ initial: "6", md: "8" }} weight="bold">
            Features
          </Heading>
          <SectionAnchor id="features" />
        </Flex>

        <Grid
          columns={{ initial: "1", sm: "2" }}
          gap={{ initial: "4", md: "5" }}
          width="100%"
        >
          {features.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              underline="hover"
              style={{ display: "block", color: "inherit" }}
            >
              <Flex direction="column" gap="1">
                <Text size="3" weight="medium">
                  {f.title}
                </Text>
                <Text size="2" style={{ color: "var(--gray-11)" }}>
                  {f.description}
                </Text>
              </Flex>
            </Link>
          ))}
        </Grid>

        <Separator size="4" />

        <Flex align="center" gap="2" id="faq">
          <Heading as="h2" size={{ initial: "6", md: "8" }} weight="bold">
            Frequently Asked Questions
          </Heading>
          <SectionAnchor id="faq" />
        </Flex>

        <Flex direction="column" gap="5" pt="2">
          {items.map((item) => (
            <FaqItem
              key={item.id}
              id={item.id}
              question={item.question}
              answer={item.answer}
            />
          ))}
        </Flex>

        <Separator size="4" />

        <Flex align="center" gap="2" id="sources">
          <Heading as="h2" size={{ initial: "6", md: "8" }} weight="bold">
            Data Sources
          </Heading>
          <SectionAnchor id="sources" />
        </Flex>

        <Text
          size={{ initial: "2", md: "3" }}
          style={{ color: "var(--gray-11)" }}
        >
          seqout indexes publicly available metadata from these sources. We
          thank the teams behind these repositories for making sequencing data
          public. We do not host or redistribute raw sequencing data.
        </Text>

        <Flex direction="column" gap="2">
          {ATTRIBUTION_SOURCES.map((src) => (
            <Text key={src.name} size={{ initial: "2", md: "3" }}>
              <Text weight="medium">{src.name}</Text> &mdash; {src.description}.{" "}
              <Link href={src.url} target="_blank" rel="noopener noreferrer">
                {src.label}
              </Link>
            </Text>
          ))}
        </Flex>

        <Separator size="4" />

        <Flex align="center" gap="2" id="contact">
          <Heading as="h2" size={{ initial: "5", md: "7" }} weight="bold">
            Feedback & Contact
          </Heading>
          <SectionAnchor id="contact" />
        </Flex>

        <Text
          size={{ initial: "2", md: "3" }}
          style={{ color: "var(--gray-11)" }}
        >
          Found a bug or have a feature request? Open an issue on{" "}
          <Link
            href="https://github.com/saketlab/seqout-web/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </Link>
          .
        </Text>
      </Flex>

      <Flex
        direction={{ initial: "column", md: "row" }}
        pt="6"
        pb="4"
        px={{ initial: "4", md: "0" }}
        align="baseline"
        gap="4"
        justify="between"
        ml={{ initial: "0", md: "13rem" }}
        mr={{ initial: "0", md: "16rem" }}
      >
        <Image
          width="198"
          height="63"
          alt="KCDH + IITB Logo"
          src="/KCDH_logo.webp"
        />
        <Text size="2">&copy; Saket Lab, 2026</Text>
      </Flex>
    </>
  );
}

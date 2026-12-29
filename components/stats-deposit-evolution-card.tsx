"use client";

import ChartFooter, { chartFooterEvents } from "@/components/chart-footer";
import SectionAnchor from "@/components/section-anchor";
import { getApexChartTheme } from "@/utils/chart-theme";
import { DB_LABELS, DB_ORDER } from "@/utils/db-colors";
import {
  EVOLUTION_CATEGORIES,
  type EvolutionDimension,
  type EvolutionUnit,
  type EvolutionYear,
  MAMMAL_KEYS,
  sharePct,
  toEvolutionYears,
} from "@/utils/deposit-evolution";
import { humanize } from "@/utils/format";
import { useReducedMotion } from "@/utils/useReducedMotion";
import { useDepositEvolution } from "@/utils/useStats";
import {
  Box,
  Flex,
  Heading,
  SegmentedControl,
  Select,
  Skeleton,
  Text,
  VisuallyHidden,
} from "@radix-ui/themes";
import type { ApexOptions } from "apexcharts";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

const FONT = "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif";

/** These archives date a whole study, so later additions fall in its first year. */
const STUDY_DATED = ["sra", "dra", "gea", "arrayexpress"];

const DIMENSION_TITLE = {
  organism: "Organisms",
  kingdom: "Kingdoms",
  species: "Species",
  tissue: "Tissues",
} as const;

type View = "share" | "count" | "compare";

const sourceLabel = (db: string) =>
  db === "all" ? "All archives, deduplicated" : (DB_LABELS[db] ?? db);

export default function StatsDepositEvolutionCard() {
  const { data, isLoading } = useDepositEvolution();
  const [dimension, setDimension] = useState<EvolutionDimension>("organism");
  const [selectedSource, setSource] = useState("all");
  const [unit, setUnit] = useState<EvolutionUnit>("samples");
  const [view, setView] = useState<View>("share");

  const sources = useMemo(
    () =>
      ["all", ...DB_ORDER].filter(
        (db) => toEvolutionYears(data?.[dimension]?.[db] ?? [], unit).length > 1,
      ),
    [data, dimension, unit],
  );
  const source = sources.includes(selectedSource) ? selectedSource : "all";
  const years = useMemo(
    () => toEvolutionYears(data?.[dimension]?.[source] ?? [], unit),
    [data, dimension, source, unit],
  );

  return (
    <Flex direction="column" width="100%" py={{ initial: "4", md: "5" }}>
      <Flex direction="column" mb="4" gap="3">
        <Flex align="center" gap="2">
          <Heading as="h2" size="5" weight="bold" ml="1">
            What gets sequenced
          </Heading>
          <SectionAnchor id="evolution" />
        </Flex>
        <Flex justify="between" align="center" gap="3" wrap="wrap">
          <Select.Root size="1" value={source} onValueChange={setSource}>
            <Select.Trigger aria-label="Archive" />
            <Select.Content>
              {sources.map((db) => (
                <Select.Item key={db} value={db}>
                  {sourceLabel(db)}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
          <Flex gap="3" align="center" wrap="wrap">
            <SegmentedControl.Root
              size="1"
              value={dimension}
              onValueChange={(v) => setDimension(v as EvolutionDimension)}
            >
              <SegmentedControl.Item value="organism">Groups</SegmentedControl.Item>
              <SegmentedControl.Item value="kingdom">Kingdoms</SegmentedControl.Item>
              <SegmentedControl.Item value="species">Species</SegmentedControl.Item>
              <SegmentedControl.Item value="tissue">Tissues</SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              size="1"
              value={unit}
              onValueChange={(v) => setUnit(v as EvolutionUnit)}
            >
              <SegmentedControl.Item value="samples">
                Samples
              </SegmentedControl.Item>
              <SegmentedControl.Item value="projects">
                Projects
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              size="1"
              value={view}
              onValueChange={(v) => setView(v as View)}
            >
              <SegmentedControl.Item value="share">Share</SegmentedControl.Item>
              <SegmentedControl.Item value="count">Count</SegmentedControl.Item>
              <SegmentedControl.Item value="compare">
                Compare years
              </SegmentedControl.Item>
            </SegmentedControl.Root>
          </Flex>
        </Flex>
        <Caption
          years={years}
          dimension={dimension}
          source={source}
          unit={unit}
        />
      </Flex>
      {isLoading ? (
        <Skeleton height="420px" />
      ) : years.length < 2 ? (
        <Flex align="center" justify="center" style={{ height: 420 }}>
          <Text size="3" color="gray">
            This breakdown is unavailable right now.
          </Text>
        </Flex>
      ) : view === "compare" ? (
        <CompareYears years={years} dimension={dimension} unit={unit} />
      ) : (
        <StackedArea
          years={years}
          dimension={dimension}
          source={source}
          unit={unit}
          asShare={view === "share"}
        />
      )}
    </Flex>
  );
}

function Caption({
  years,
  dimension,
  source,
  unit,
}: {
  years: EvolutionYear[];
  dimension: EvolutionDimension;
  source: string;
  unit: EvolutionUnit;
}) {
  const classified = years.reduce((n, y) => n + y.total, 0);
  const all = years.reduce((n, y) => n + y.total + y.unclassified, 0);
  if (!all) return null;
  const isTissue = dimension === "tissue";
  const noun = isTissue ? "tissue" : "organism";
  const bySample = unit === "samples";
  return (
    <Text size="1" color="gray">
      {((classified / all) * 100).toFixed(0)}% of {humanize(Math.round(all))}{" "}
      {isTissue ? "mammalian " : ""}
      {unit} have a known {noun}. Microarrays excluded.
      {source === "all" && " Mirrored projects count once."}
      {!bySample && ` Projects with several ${noun}s are split by sample count.`}
      {bySample &&
        (isTissue || STUDY_DATED.includes(source)) &&
        " Samples are dated by study release."}
      {isTissue &&
        " Tissues are AI-extracted. Cell cultures, organoids and xenografts excluded."}
      {bySample &&
        !isTissue &&
        (source === "all" || source === "ena") &&
        " 2021 and 2022 peaks: SARS-CoV-2 surveillance."}
      {bySample &&
        isTissue &&
        " 2023 peak: 800,000 single brain nuclei from methylation atlases."}
      {!bySample &&
        !isTissue &&
        (source === "all" || source === "sra") &&
        " 2019 virus peak: 7,000 influenza projects."}
      {!bySample &&
        !isTissue &&
        (source === "all" || source === "geo") &&
        " 2024 fly and worm peak: 2,500 series, mostly ENCODE."}
    </Text>
  );
}

function StackedArea({
  years,
  dimension,
  source,
  unit,
  asShare,
}: {
  years: EvolutionYear[];
  dimension: EvolutionDimension;
  source: string;
  unit: EvolutionUnit;
  asShare: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const reduced = useReducedMotion();
  const chartId = "seqout-deposit-evolution";

  const series = useMemo(
    () =>
      EVOLUTION_CATEGORIES[dimension].map((c) => ({
        name: c.label,
        color: isDark ? c.dark : c.light,
        data: years.map((y) => ({
          x: y.year,
          y: asShare ? sharePct(y, [c.key]) : (y.counts[c.key] ?? 0),
        })),
      })),
    [years, dimension, asShare, isDark],
  );

  const options = useMemo<ApexOptions>(() => {
    const theme = getApexChartTheme(isDark);
    const filename = `${chartId}-${dimension}-${unit}-${source}`;
    const keys = EVOLUTION_CATEGORIES[dimension].map((c) => c.key);
    const first = years[0].year;
    const last = years[years.length - 1].year;
    return {
      chart: {
        id: chartId,
        type: "area",
        stacked: true,
        background: theme.background,
        foreColor: theme.foreColor,
        toolbar: {
          show: false,
          export: { png: { filename }, svg: { filename } },
        },
        zoom: { enabled: false },
        animations: { enabled: !reduced },
        events: chartFooterEvents,
      },
      title: {
        text:
          dimension === "tissue"
            ? `Tissues in new mammalian sequencing ${unit}`
            : `${DIMENSION_TITLE[dimension]} in new sequencing ${unit}`,
        style: {
          fontSize: "16px",
          fontWeight: "600",
          fontFamily: FONT,
          color: theme.titleColor,
        },
      },
      subtitle: {
        text: `${asShare ? `Share of ${unit}` : `New ${unit}`} per year. ${sourceLabel(source)}`,
        style: {
          fontSize: "12px",
          fontFamily: FONT,
          color: theme.subtitleColor,
        },
      },
      stroke: { curve: "straight", width: 1, colors: [theme.background] },
      fill: { type: "solid", opacity: 0.9 },
      dataLabels: { enabled: false },
      xaxis: {
        type: "numeric",
        min: first,
        max: last,
        // one tick per year, so every label sits on a data point
        tickAmount: last - first,
        decimalsInFloat: 0,
        labels: {
          formatter: (v) => String(Math.round(Number(v))),
          hideOverlappingLabels: true,
        },
        tooltip: { enabled: false },
      },
      yaxis: {
        max: asShare ? 100 : undefined,
        labels: {
          formatter: (v) =>
            asShare ? `${Math.round(v)}%` : humanize(Math.round(v)),
        },
        title: { text: asShare ? `Share of ${unit}` : `New ${unit}` },
      },
      legend: {
        position: "top",
        horizontalAlign: "left",
        fontSize: "13px",
        fontFamily: FONT,
        labels: { colors: theme.legendLabelColor },
        // hiding a band would leave shares that no longer sum to 100
        onItemClick: { toggleDataSeries: !asShare },
      },
      grid: {
        strokeDashArray: 4,
        borderColor: theme.gridBorderColor,
        padding: { top: 12, bottom: 16 },
      },
      tooltip: {
        shared: true,
        intersect: false,
        theme: isDark ? "dark" : "light",
        x: { formatter: (v) => String(Math.round(Number(v))) },
        y: {
          formatter: (_v, opts) => {
            const y = years[opts?.dataPointIndex ?? -1];
            const key = keys[opts?.seriesIndex ?? -1];
            if (!y || !key) return "";
            const n = Math.round(y.counts[key] ?? 0).toLocaleString();
            return `${sharePct(y, [key]).toFixed(1)}% (${n})`;
          },
        },
      },
    };
  }, [years, dimension, source, unit, asShare, isDark, reduced]);

  return (
    <>
      <VisuallyHidden asChild>
        <p>
          {`Stacked area chart: ${options.title?.text}, for ${series
            .map((s) => s.name)
            .join(", ")}. The Compare years view lists the values.`}
        </p>
      </VisuallyHidden>
      <Chart
        key={`${dimension}-${unit}-${asShare}`}
        type="area"
        options={options}
        series={series}
        height={460}
        width="100%"
      />
      <ChartFooter chartId={chartId} />
    </>
  );
}

function CompareYears({
  years,
  dimension,
  unit,
}: {
  years: EvolutionYear[];
  dimension: EvolutionDimension;
  unit: EvolutionUnit;
}) {
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const a = years.find((y) => y.year === from) ?? years[0];
  const b = years.find((y) => y.year === to) ?? years[years.length - 1];

  const rows = [
    ...(dimension === "organism"
      ? [{ label: "All mammals", keys: MAMMAL_KEYS, bold: true }]
      : []),
    ...EVOLUTION_CATEGORIES[dimension].map((c) => ({
      label: c.label,
      keys: [c.key],
      bold: false,
    })),
  ].map((r) => ({ ...r, a: sharePct(a, r.keys), b: sharePct(b, r.keys) }));
  const max = Math.max(...rows.flatMap((r) => [r.a, r.b]), 1);

  return (
    <Flex direction="column" gap="3">
      <Flex align="center" gap="4" wrap="wrap">
        <YearSelect
          label="First year"
          color="var(--gray-8)"
          years={years}
          row={a}
          onChange={setFrom}
        />
        <YearSelect
          label="Second year"
          color="var(--accent-9)"
          years={years}
          row={b}
          onChange={setTo}
        />
      </Flex>
      <Box style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <Th align="left">
                {DIMENSION_TITLE[dimension]}
              </Th>
              <Th align="left">
                Share of {unit}
              </Th>
              <Th align="right">Change</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.label}
                style={{ borderTop: "1px solid var(--gray-a4)" }}
              >
                <th
                  scope="row"
                  style={{
                    ...CELL,
                    width: "30%",
                    textAlign: "left",
                    whiteSpace: "normal",
                  }}
                >
                  <Text size="2" weight={r.bold ? "bold" : "regular"}>
                    {r.label}
                  </Text>
                </th>
                <td style={CELL}>
                  <ShareRow pct={r.a} max={max} color="var(--gray-8)" />
                  <ShareRow pct={r.b} max={max} color="var(--accent-9)" />
                </td>
                <td style={{ ...CELL, textAlign: "right" }}>
                  <Text size="2" weight={r.bold ? "bold" : "regular"}>
                    {formatChange(r.b - r.a)}
                  </Text>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Flex>
  );
}

function YearSelect({
  label,
  color,
  years,
  row,
  onChange,
}: {
  label: string;
  color: string;
  years: EvolutionYear[];
  row: EvolutionYear;
  onChange: (year: number) => void;
}) {
  return (
    <Flex align="center" gap="2">
      <Box
        style={{ width: 12, height: 12, borderRadius: 2, background: color }}
      />
      <Select.Root
        size="1"
        value={String(row.year)}
        onValueChange={(v) => onChange(Number(v))}
      >
        <Select.Trigger aria-label={label} />
        <Select.Content>
          {years.map((y) => (
            <Select.Item key={y.year} value={String(y.year)}>
              {y.year}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
      <Text size="1" color="gray">
        n = {Math.round(row.total).toLocaleString()}
      </Text>
    </Flex>
  );
}

function ShareRow({
  pct,
  max,
  color,
}: {
  pct: number;
  max: number;
  color: string;
}) {
  return (
    <Flex align="center" gap="2" style={{ height: 16 }}>
      <Box
        style={{
          // leaves room for the value label at the longest bar
          width: `calc((100% - 56px) * ${pct / max})`,
          minWidth: 2,
          height: 12,
          borderRadius: "0 3px 3px 0",
          background: color,
        }}
      />
      <Text size="1" color="gray" style={{ fontVariantNumeric: "tabular-nums" }}>
        {pct.toFixed(1)}%
      </Text>
    </Flex>
  );
}

function Th({
  align,
  children,
}: {
  align: "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <th scope="col" style={{ ...CELL, textAlign: align }}>
      <Text size="1" color="gray" weight="medium">
        {children}
      </Text>
    </th>
  );
}

function formatChange(pp: number): string {
  const rounded = Math.abs(pp).toFixed(1);
  if (rounded === "0.0") return "0.0 pp";
  return `${pp > 0 ? "+" : "\u2212"}${rounded} pp`;
}

const CELL = {
  padding: "8px",
  fontWeight: "inherit",
  whiteSpace: "nowrap",
  fontVariantNumeric: "tabular-nums",
} as const;

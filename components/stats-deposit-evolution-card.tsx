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
  withKingdomRest,
} from "@/utils/deposit-evolution";
import { humanize } from "@/utils/format";
import { useReducedMotion } from "@/utils/useReducedMotion";
import { useDepositEvolution } from "@/utils/useStats";
import {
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

  const bySource = useMemo(() => {
    if (!data || dimension !== "species") return data?.[dimension];
    return Object.fromEntries(
      Object.entries(data.species).map(([db, points]) => [
        db,
        withKingdomRest(points, data.kingdom[db] ?? []),
      ]),
    );
  }, [data, dimension]);

  const sources = useMemo(
    () =>
      ["all", ...DB_ORDER].filter(
        (db) => toEvolutionYears(bySource?.[db] ?? [], unit).length > 1,
      ),
    [bySource, unit],
  );
  const source = sources.includes(selectedSource) ? selectedSource : "all";
  const years = useMemo(
    () => toEvolutionYears(bySource?.[source] ?? [], unit),
    [bySource, source, unit],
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
              <SegmentedControl.Item value="species">
                Species
              </SegmentedControl.Item>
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
        <CompareYears
          years={years}
          dimension={dimension}
          source={source}
          unit={unit}
        />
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
  const [picked, setPicked] = useState<string | null>(null);
  const focus = EVOLUTION_CATEGORIES[dimension].find((c) => c.key === picked);
  const focusKey = focus?.key;

  const series = useMemo(
    () =>
      EVOLUTION_CATEGORIES[dimension].map((c) => ({
        name: c.label,
        color: isDark ? c.dark : c.light,
        data: years.map((y) => ({
          x: y.year,
          // zeroed rather than dropped, so every legend entry stays clickable
          y:
            focusKey !== undefined && c.key !== focusKey
              ? 0
              : asShare
                ? sharePct(y, [c.key])
                : (y.counts[c.key] ?? 0),
        })),
      })),
    [years, dimension, asShare, isDark, focusKey],
  );

  const options = useMemo<ApexOptions>(() => {
    const theme = getApexChartTheme(isDark);
    const filename = `${chartId}-${dimension}-${unit}-${source}`;
    const keys = EVOLUTION_CATEGORIES[dimension].map((c) => c.key);
    const toggleFocus = (index = -1) =>
      setPicked((k) => (k === keys[index] ? null : (keys[index] ?? null)));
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
        events: {
          ...chartFooterEvents,
          legendClick: (_chart, index) => toggleFocus(index),
          markerClick: (_e, _chart, opts) => toggleFocus(opts?.seriesIndex),
        },
      },
      title: {
        text:
          focus
            ? `${focus.label} in new ${dimension === "tissue" ? "mammalian " : ""}sequencing ${unit}`
            : dimension === "tissue"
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
      ...(focus && {
        markers: {
          size: keys.map((k) => (k === focus.key ? 4 : 0)),
          hover: { sizeOffset: 0 },
        },
      }),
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
        max: asShare && !focus ? 100 : undefined,
        labels: {
          formatter: (v) =>
            asShare ? `${focus ? v.toFixed(1) : Math.round(v)}%` : humanize(Math.round(v)),
        },
        title: { text: asShare ? `Share of ${unit}` : `New ${unit}` },
      },
      legend: {
        position: "top",
        horizontalAlign: "left",
        fontSize: "13px",
        fontFamily: FONT,
        labels: {
          colors: keys.map((k) =>
            focus && k !== focus.key
              ? theme.foreColor
              : theme.legendLabelColor,
          ),
        },
        onItemClick: { toggleDataSeries: false },
      },
      grid: {
        strokeDashArray: 4,
        borderColor: theme.gridBorderColor,
        padding: { top: 12, bottom: 16 },
      },
      tooltip: {
        shared: true,
        intersect: false,
        enabledOnSeries: focus ? [keys.indexOf(focus.key)] : undefined,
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
  }, [years, dimension, source, unit, asShare, isDark, reduced, focus]);

  return (
    <>
      <Text size="1" color="gray" mb="2">
        Click a legend entry to show it alone, again to show all.
      </Text>
      <VisuallyHidden asChild>
        <p>
          {`Stacked area chart: ${options.title?.text}, for ${series
            .map((s) => s.name)
            .join(", ")}. `}
        </p>
      </VisuallyHidden>
      <Chart
        key={`${dimension}-${unit}-${asShare}-${focusKey}`}
        type="area"
        options={options}
        series={series}
        height={dimension === "species" ? 520 : 460}
        width="100%"
      />
      <ChartFooter chartId={chartId} />
    </>
  );
}

function CompareYears({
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
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const reduced = useReducedMotion();
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const a = years.find((y) => y.year === from) ?? years[0];
  const b = years.find((y) => y.year === to) ?? years[years.length - 1];
  const chartId = "seqout-deposit-evolution-compare";

  const rows = useMemo(
    () =>
      [
        ...(dimension === "organism"
          ? [{ label: "All mammals", keys: MAMMAL_KEYS }]
          : []),
        ...EVOLUTION_CATEGORIES[dimension].map((c) => ({
          label: c.label,
          keys: [c.key],
        })),
      ].map((r) => ({
        label: r.label,
        a: sharePct(a, r.keys),
        b: sharePct(b, r.keys),
      })),
    [a, b, dimension],
  );

  const options = useMemo<ApexOptions>(() => {
    const theme = getApexChartTheme(isDark);
    const longest = Math.max(...rows.flatMap((r) => [r.a, r.b]), 1);
    const filename = `${chartId}-${dimension}-${unit}-${source}-${a.year}-${b.year}`;
    return {
      chart: {
        id: chartId,
        type: "bar",
        background: theme.background,
        foreColor: theme.foreColor,
        toolbar: {
          show: false,
          export: { png: { filename }, svg: { filename } },
        },
        animations: { enabled: !reduced },
        events: chartFooterEvents,
      },
      title: {
        text: `${DIMENSION_TITLE[dimension]}, ${a.year} and ${b.year}`,
        style: {
          fontSize: "16px",
          fontWeight: "600",
          fontFamily: FONT,
          color: theme.titleColor,
        },
      },
      subtitle: {
        text: `Share of ${unit}. ${sourceLabel(source)}`,
        style: {
          fontSize: "12px",
          fontFamily: FONT,
          color: theme.subtitleColor,
        },
      },
      colors: [isDark ? "#60646c" : "#b9bbc6", "#3e63dd"],
      plotOptions: {
        bar: {
          horizontal: true,
          borderRadius: 2,
          barHeight: "70%",
          dataLabels: { position: "top" },
        },
      },
      dataLabels: {
        enabled: true,
        // Apex moves a "start" label onto any bar shorter than its text
        textAnchor: "middle",
        offsetX: 22,
        style: {
          fontSize: "11px",
          fontWeight: 400,
          fontFamily: FONT,
          colors: [theme.dataLabelColor],
        },
        formatter: (v) => `${Number(v).toFixed(1)}%`,
      },
      xaxis: {
        categories: rows.map((r) => `${r.label} (${formatChange(r.b - r.a)})`),
        // room for the labels past the longest bar
        max: longest * 1.1,
        labels: { show: false },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: { labels: { maxWidth: 300, style: { fontSize: "12px" } } },
      legend: {
        position: "top",
        horizontalAlign: "left",
        fontSize: "13px",
        fontFamily: FONT,
        labels: { colors: theme.legendLabelColor },
        onItemClick: { toggleDataSeries: false },
      },
      grid: { show: false, padding: { bottom: 16 } },
      tooltip: { enabled: false },
      responsive: [
        {
          breakpoint: 640,
          options: {
            xaxis: { max: longest * 1.5 },
            yaxis: { labels: { maxWidth: 190, style: { fontSize: "10px" } } },
          },
        },
      ],
    };
  }, [rows, a, b, dimension, source, unit, isDark, reduced]);

  return (
    <>
      <Flex align="center" gap="4" wrap="wrap" mb="3">
        <YearSelect label="First year" years={years} row={a} onChange={setFrom} />
        <YearSelect label="Second year" years={years} row={b} onChange={setTo} />
      </Flex>
      <VisuallyHidden asChild>
        <p>
          {`Bar chart: ${options.title?.text}. ${rows
            .map((r) => `${r.label}: ${r.a.toFixed(1)}%, ${r.b.toFixed(1)}%`)
            .join(". ")}.`}
        </p>
      </VisuallyHidden>
      <Chart
        key={`${dimension}-${unit}-${source}`}
        type="bar"
        options={options}
        series={[
          {
            name: `${a.year} (n = ${Math.round(a.total).toLocaleString()})`,
            data: rows.map((r) => r.a),
          },
          {
            name: `${b.year} (n = ${Math.round(b.total).toLocaleString()})`,
            data: rows.map((r) => r.b),
          },
        ]}
        height={130 + rows.length * 44}
        width="100%"
      />
      <ChartFooter chartId={chartId} />
    </>
  );
}

function YearSelect({
  label,
  years,
  row,
  onChange,
}: {
  label: string;
  years: EvolutionYear[];
  row: EvolutionYear;
  onChange: (year: number) => void;
}) {
  return (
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
  );
}

function formatChange(pp: number): string {
  const rounded = Math.abs(pp).toFixed(1);
  if (rounded === "0.0") return "0.0 pp";
  return `${pp > 0 ? "+" : "\u2212"}${rounded} pp`;
}

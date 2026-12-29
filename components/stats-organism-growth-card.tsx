"use client";

import ChartFooter, { chartFooterEvents } from "@/components/chart-footer";
import SectionAnchor from "@/components/section-anchor";
import { getApexChartTheme } from "@/utils/chart-theme";
import { SERVER_URL } from "@/utils/constants";
import { DB_COLORS, DB_DASH, DB_LABELS, DB_ORDER } from "@/utils/db-colors";
import { type EvolutionUnit, organismLine } from "@/utils/deposit-evolution";
import { humanize } from "@/utils/format";
import { fetchJsonWithIndexedDbCache } from "@/utils/indexeddb-cache";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import {
  Flex,
  Heading,
  Popover,
  ScrollArea,
  SegmentedControl,
  Skeleton,
  Text,
  TextField,
  VisuallyHidden,
} from "@radix-ui/themes";
import { useQuery } from "@tanstack/react-query";
import type { ApexOptions } from "apexcharts";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { OrganismDeposits } from "@/utils/types";
import { useReducedMotion } from "@/utils/useReducedMotion";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

type Mode = "absolute" | "percentage";
type View = "cumulative" | "yearly";

const ALL = "all";
const SERIES_ORDER = [ALL, ...DB_ORDER];

interface OrganismTotal {
  organism: string;
  common_name: string | null;
  geo: number;
  sra: number;
  arrayexpress: number;
  ena: number;
  total: number;
}

interface OrganismTotalsResponse {
  organisms: OrganismTotal[];
  total_organisms: number;
  took_ms: number;
}

interface OrganismSearchResult {
  organism: string;
  total: number;
  common_name: string | null;
}

interface OrganismSearchResponse {
  organisms: OrganismSearchResult[];
  took_ms: number;
}

async function fetchOrganismTotals(): Promise<OrganismTotalsResponse> {
  return fetchJsonWithIndexedDbCache<OrganismTotalsResponse>(
    `${SERVER_URL}/stats/organism-totals?limit=20`,
  );
}

async function fetchOrganismSearch(q: string): Promise<OrganismSearchResponse> {
  return fetchJsonWithIndexedDbCache<OrganismSearchResponse>(
    `${SERVER_URL}/stats/organism-search?q=${encodeURIComponent(q)}&limit=20`,
  );
}

async function fetchOrganismDeposits(
  organism: string,
): Promise<OrganismDeposits> {
  return fetchJsonWithIndexedDbCache<OrganismDeposits>(
    `${SERVER_URL}/stats/organism-deposits?organism=${encodeURIComponent(organism)}`,
  );
}

export default function StatsOrganismGrowthCard() {
  const [organism, setOrganism] = useState<string>("");
  const [commonName, setCommonName] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("absolute");
  const [unit, setUnit] = useState<EvolutionUnit>("samples");
  const [view, setView] = useState<View>("cumulative");
  const [logScale, setLogScale] = useState(false);
  const [organismQuery, setOrganismQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [organismOpen, setOrganismOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const reduced = useReducedMotion();

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(organismQuery), 250);
    return () => clearTimeout(id);
  }, [organismQuery]);

  const { data: totalsData, isLoading: totalsLoading } = useQuery({
    queryKey: ["organism-totals"],
    queryFn: fetchOrganismTotals,
    staleTime: Infinity,
  });

  const { data: searchData, isFetching: searchFetching } = useQuery({
    queryKey: ["organism-search", debouncedQuery],
    queryFn: () => fetchOrganismSearch(debouncedQuery),
    staleTime: 60_000,
    enabled: debouncedQuery.length >= 2,
  });

  const selectedOrganism =
    organism || totalsData?.organisms?.[0]?.organism || "";

  const selectedCommonName =
    commonName ?? totalsData?.organisms?.[0]?.common_name ?? null;

  const { data: growthData, isLoading: growthLoading } = useQuery({
    queryKey: ["organism-deposits", selectedOrganism],
    queryFn: () => fetchOrganismDeposits(selectedOrganism),
    staleTime: Infinity,
    enabled: !!selectedOrganism,
  });

  const chartSeries = useMemo(() => {
    if (!growthData) return [];
    const lines = SERIES_ORDER.filter((db) => growthData.series[db]?.length).map(
      (db) => ({
        db,
        name: db === ALL ? "All archives, deduplicated" : DB_LABELS[db],
        data: organismLine(
          growthData.series[db],
          growthData.totals[db] ?? [],
          unit,
          { cumulative: view === "cumulative", asShare: mode === "percentage" },
        ),
        color:
          db === ALL ? getApexChartTheme(isDark).titleColor : DB_COLORS[db],
      }),
    );
    // the shared tooltip matches series by index, so every line needs every year
    const years = [
      ...new Set(lines.flatMap((l) => l.data.map((p) => p.x))),
    ].sort((a, b) => a - b);
    return lines.map((l) => {
      const byYear = new Map(l.data.map((p) => [p.x, p.y]));
      return { ...l, data: years.map((x) => ({ x, y: byYear.get(x) ?? null })) };
    });
  }, [growthData, view, mode, unit, isDark]);

  const dashArray = useMemo(
    () => chartSeries.map((s) => DB_DASH[s.db] ?? 0),
    [chartSeries],
  );

  const yearRange = useMemo(() => {
    const years = chartSeries.flatMap((s) => s.data.map((p) => p.x));
    return years.length
      ? { min: Math.min(...years), max: Math.max(...years) }
      : null;
  }, [chartSeries]);

  const chartOptions = useMemo<ApexOptions>(
    () => {
      const theme = getApexChartTheme(isDark);
      return {
      chart: {
        id: "seqout-organism-growth",
        type: view === "cumulative" ? "area" : "line",
        background: theme.background,
        toolbar: {
          show: true,
          tools: {
            download: false,
            selection: true,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true,
          },
          export: {
            png: {
              filename: `seqout-organism-growth-${selectedOrganism.replace(/\s+/g, "-").toLowerCase()}`,
            },
            svg: {
              filename: `seqout-organism-growth-${selectedOrganism.replace(/\s+/g, "-").toLowerCase()}`,
            },
          },
        },
        foreColor: theme.foreColor,
        zoom: { enabled: true },
        animations: { enabled: !reduced },
        events: chartFooterEvents,
      },
      title: {
        text: selectedCommonName
          ? `Organism growth: ${selectedCommonName.charAt(0).toUpperCase() + selectedCommonName.slice(1)} (${selectedOrganism})`
          : `Organism growth: ${selectedOrganism}`,
        align: "left",
        style: {
          fontSize: "16px",
          fontWeight: "600",
          fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
          color: theme.titleColor,
        },
      },
      subtitle: {
        text: `${view === "cumulative" ? "Cumulative" : "Yearly"} sequencing ${unit}${mode === "percentage" ? ", share of all organisms" : ""}`,
        align: "left",
        style: {
          fontSize: "12px",
          fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
          color: theme.subtitleColor,
        },
      },
      stroke: {
        curve: "straight",
        width: chartSeries.map((s) => (s.db === ALL ? 3 : 1.5)),
        dashArray,
      },
      fill: {
        type: view === "cumulative" ? "gradient" : "solid",
        gradient: {
          opacityFrom: 0.25,
          opacityTo: 0.02,
        },
      },
      xaxis: {
        type: "numeric",
        min: yearRange?.min,
        max: yearRange?.max,
        tickAmount: yearRange ? yearRange.max - yearRange.min : undefined,
        decimalsInFloat: 0,
        labels: {
          formatter: (v) => String(Math.round(Number(v))),
          hideOverlappingLabels: true,
        },
      },
      yaxis: {
        logarithmic: logScale,
        labels: {
          formatter: (value) =>
            mode === "percentage"
              ? `${value.toFixed(1)}%`
              : humanize(Math.round(value)),
        },
        title: {
          text:
            mode === "percentage"
              ? `% of all ${unit}`
              : unit === "samples"
                ? "Samples"
                : "Projects",
        },
      },
      dataLabels: { enabled: false },
      legend: {
        position: "top",
        horizontalAlign: "left",
        fontSize: "13px",
        fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
        labels: { colors: theme.legendLabelColor },
      },
      grid: {
        strokeDashArray: 4,
        borderColor: theme.gridBorderColor,
        padding: { top: 12, bottom: 16 },
      },
      tooltip: {
        theme: isDark ? "dark" : "light",
        shared: true,
        intersect: false,
        x: { formatter: (v) => String(Math.round(Number(v))) },
        y: {
          formatter: (value) =>
            value == null
              ? "none"
              : mode === "percentage"
                ? `${value.toFixed(2)}%`
                : Math.round(value).toLocaleString(),
        },
      },
      };
    },
    [
      mode,
      view,
      logScale,
      isDark,
      yearRange,
      chartSeries,
      unit,
      selectedOrganism,
      selectedCommonName,
      reduced,
      dashArray,
    ],
  );

  const formatLabel = (o: { organism: string; common_name: string | null }) =>
    o.common_name ? `${o.organism} (${o.common_name})` : o.organism;

  const defaultItems = useMemo(() => {
    if (!totalsData?.organisms) return [];
    return totalsData.organisms.map((o) => ({
      value: o.organism,
      commonName: o.common_name,
      label: formatLabel(o),
    }));
  }, [totalsData]);

  const searchItems = useMemo(() => {
    if (!searchData?.organisms) return [];
    return searchData.organisms.map((o) => ({
      value: o.organism,
      commonName: o.common_name,
      label: formatLabel(o),
    }));
  }, [searchData]);

  const displayItems = debouncedQuery.length >= 2 ? searchItems : defaultItems;
  const isSearching = debouncedQuery.length >= 2 && searchFetching;

  return (
    <Flex
      direction="column"
      width="100%"
      py={{ initial: "4", md: "5" }}
    >
      <Flex direction="column" mb="4" gap="3">
        <Flex align="center" gap="2">
          <Heading as="h2" size="5" weight="bold" ml="1">
            Organism growth
          </Heading>
          <SectionAnchor id="organisms" />
        </Flex>
        <Flex justify="between" align="center" gap="3" wrap="wrap">
          <Flex align="center">
            {!totalsLoading && defaultItems.length > 0 && (
              <Popover.Root
                open={organismOpen}
                onOpenChange={(open) => {
                  setOrganismOpen(open);
                  if (!open) {
                    setOrganismQuery("");
                    setDebouncedQuery("");
                  }
                }}
              >
                <Popover.Trigger>
                  <button
                    type="button"
                    style={{
                      minWidth: 220,
                      maxWidth: 350,
                      padding: "4px 12px",
                      borderRadius: "var(--radius-2)",
                      border: "1px solid var(--gray-a7)",
                      background: "var(--color-surface)",
                      color: "var(--gray-12)",
                      fontSize: "var(--font-size-1)",
                      cursor: "pointer",
                      textAlign: "left",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {selectedOrganism || "Select organism"}
                  </button>
                </Popover.Trigger>
                <Popover.Content
                  side="bottom"
                  align="start"
                  sideOffset={4}
                  style={{ width: 320, padding: 0 }}
                  onOpenAutoFocus={(e) => {
                    e.preventDefault();
                    searchInputRef.current?.focus();
                  }}
                >
                  <Flex direction="column" gap="2" p="2">
                    <TextField.Root
                      ref={searchInputRef}
                      value={organismQuery}
                      onChange={(e) => setOrganismQuery(e.target.value)}
                      placeholder="Search organisms"
                      size="2"
                    >
                      <TextField.Slot>
                        <MagnifyingGlassIcon height="16" width="16" />
                      </TextField.Slot>
                    </TextField.Root>
                    <ScrollArea style={{ maxHeight: 240 }} scrollbars="vertical">
                      <Flex direction="column">
                        {isSearching ? (
                          <Text
                            size="2"
                            color="gray"
                            style={{ padding: "6px 8px" }}
                          >
                            Searching...
                          </Text>
                        ) : displayItems.length > 0 ? (
                          displayItems.map((item) => (
                            <button
                              type="button"
                              key={item.value}
                              onClick={() => {
                                setOrganism(item.value);
                                setCommonName(item.commonName);
                                setOrganismOpen(false);
                                setOrganismQuery("");
                                setDebouncedQuery("");
                              }}
                              style={{
                                padding: "6px 8px",
                                borderRadius: "var(--radius-1)",
                                border: "none",
                                background:
                                  item.value === selectedOrganism
                                    ? "var(--accent-a4)"
                                    : "transparent",
                                color: "var(--gray-12)",
                                fontSize: "var(--font-size-1)",
                                cursor: "pointer",
                                textAlign: "left",
                                width: "100%",
                              }}
                            >
                              {item.label}
                            </button>
                          ))
                        ) : (
                          <Text
                            size="2"
                            color="gray"
                            style={{ padding: "6px 8px" }}
                          >
                            No organisms found.
                          </Text>
                        )}
                      </Flex>
                    </ScrollArea>
                  </Flex>
                </Popover.Content>
              </Popover.Root>
            )}
          </Flex>
          <Flex gap="3" align="center" wrap="wrap">
            <SegmentedControl.Root
              value={logScale ? "log" : "linear"}
              onValueChange={(v) => setLogScale(v === "log")}
              size="1"
            >
              <SegmentedControl.Item value="linear">Linear</SegmentedControl.Item>
              <SegmentedControl.Item value="log">Log</SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              value={unit}
              onValueChange={(v) => setUnit(v as EvolutionUnit)}
              size="1"
            >
              <SegmentedControl.Item value="samples">Samples</SegmentedControl.Item>
              <SegmentedControl.Item value="projects">
                Projects
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              value={view}
              onValueChange={(v) => setView(v as View)}
              size="1"
            >
              <SegmentedControl.Item value="cumulative">
                Cumulative
              </SegmentedControl.Item>
              <SegmentedControl.Item value="yearly">
                Yearly
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              value={mode}
              onValueChange={(v) => setMode(v as Mode)}
              size="1"
            >
              <SegmentedControl.Item value="absolute">
                Absolute
              </SegmentedControl.Item>
              <SegmentedControl.Item value="percentage">
                Percentage
              </SegmentedControl.Item>
            </SegmentedControl.Root>
          </Flex>
        </Flex>
        <Text size="1" color="gray">
          Microarrays excluded. The deduplicated line counts mirrored projects
          once.
          {unit === "projects" && " Mixed-species projects are split by sample count."}
        </Text>
      </Flex>
      {growthLoading || totalsLoading ? (
        <Flex
          direction="column"
          align="center"
          justify="center"
          gap="3"
          style={{ height: 400 }}
        >
          <Skeleton width="60%" height="16px" />
          <Text size="2" color="gray">
            Loading organism growth data…
          </Text>
          <Skeleton width="100%" height="300px" />
        </Flex>
      ) : chartSeries.length > 0 ? (
        <>
          <VisuallyHidden asChild>
            <p>
              {`${view === "cumulative" ? "Area" : "Line"} chart: ${chartOptions.title
                ?.text} over time, for ${chartSeries
                .map((s) => s.name)
                .join(", ")}.`}
            </p>
          </VisuallyHidden>
          <Chart
            type={view === "cumulative" ? "area" : "line"}
            options={chartOptions}
            series={chartSeries}
            height={400}
            width="100%"
          />
          <ChartFooter chartId="seqout-organism-growth" />
        </>
      ) : (
        <Flex align="center" justify="center" style={{ height: 400 }}>
          <Text size="3" color="gray">
            No sequencing data found for this organism.
          </Text>
        </Flex>
      )}
    </Flex>
  );
}

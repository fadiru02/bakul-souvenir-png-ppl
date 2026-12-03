"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  buildCatalogHref,
  removeCatalogFilterToken,
  removeCatalogTextQuery,
} from "@/features/catalog/public-filters";
import type {
  PublicFilterGroup,
  PublicProductFilters,
  PublicProductSort,
} from "@/features/catalog/public-types";

const sortOptions: { value: PublicProductSort; label: string }[] = [
  { value: "newest", label: "Terbaru" },
  { value: "name_asc", label: "Nama A-Z" },
  { value: "price_asc", label: "Harga terendah" },
  { value: "price_desc", label: "Harga tertinggi" },
];

const priceRangeOptions = [
  { value: "all", label: "Semua harga" },
  { value: "lt25", label: "< Rp25.000" },
  { value: "25to75", label: "Rp25.000–Rp75.000" },
  { value: "gt75", label: "> Rp75.000" },
];

function normalizeValue(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function CatalogFilters({
  groups,
  filters,
}: {
  groups: PublicFilterGroup[];
  filters: PublicProductFilters;
}) {
  const [query, setQuery] = useState(filters.q);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = groups.flatMap((group) =>
    group.options.map((option) => ({
      group,
      option,
      value: `${group.label}:${option.slug};`,
    })),
  );

  const currentSegment = query.split(";").pop()?.trim() ?? "";
  const normalizedSegment = normalizeValue(currentSegment);
  const filteredSuggestions = suggestions.filter((item) => {
    if (!normalizedSegment) {
      return true;
    }

    return (
      normalizeValue(item.value).includes(normalizedSegment) ||
      normalizeValue(item.option.label).includes(normalizedSegment) ||
      normalizeValue(item.group.label).includes(normalizedSegment)
    );
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeFilters = groups.flatMap((group) =>
    (filters.selections[group.key] ?? []).flatMap((slug) => {
      const option = group.options.find((item) => item.slug === slug);
      return option ? [{ group, option }] : [];
    }),
  );

  function handleSelectSuggestion(suggestion: (typeof suggestions)[number]) {
    setQuery((current) => {
      const segments = current.split(";");
      segments.pop();
      const kept = segments.map((segment) => segment.trim()).filter(Boolean);
      kept.push(suggestion.value.trim());
      return `${kept.join("; ")}; `;
    });
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || filteredSuggestions.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((current) =>
        current >= filteredSuggestions.length - 1 ? 0 : current + 1,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((current) =>
        current <= 0 ? filteredSuggestions.length - 1 : current - 1,
      );
    } else if (event.key === "Enter" && filteredSuggestions[highlightedIndex]) {
      event.preventDefault();
      handleSelectSuggestion(filteredSuggestions[highlightedIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        action="/produk"
        method="get"
        className="rounded-none border border-[#8bbb92] bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="relative flex-1 space-y-1.5" ref={containerRef}>
            <label htmlFor="catalog-q" className="text-sm font-medium text-[#092328]">
              Cari produk
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#1a4241]"
                aria-hidden="true"
              />
              <Input
                id="catalog-q"
                name="q"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlightedIndex(0);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder="Cari produk atau kategori..."
                className="pl-9"
                autoComplete="off"
              />
            </div>

            {open && filteredSuggestions.length > 0 ? (
              <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto border border-[#8bbb92] bg-white shadow-lg">
                {filteredSuggestions.map((suggestion, index) => (
                  <button
                    key={`${suggestion.group.key}:${suggestion.option.slug}`}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelectSuggestion(suggestion)}
                    className={
                      index === highlightedIndex
                        ? "flex w-full items-center justify-between bg-[#092328] px-3 py-2 text-left text-sm text-white"
                        : "flex w-full items-center justify-between px-3 py-2 text-left text-sm text-[#092328] hover:bg-[#8bbb92]"
                    }
                  >
                    <span>{suggestion.value}</span>
                    <span className="text-xs opacity-70">
                      {suggestion.option.label}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="catalog-sort" className="text-sm font-medium text-[#092328]">
              Urutkan
            </label>
            <NativeSelect
              id="catalog-sort"
              name="sort"
              defaultValue={filters.sort}
              className="w-full lg:w-44"
            >
              {sortOptions.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="catalog-price-range"
              className="text-sm font-medium text-[#092328]"
            >
              Rentang harga
            </label>
            <NativeSelect
              id="catalog-price-range"
              name="priceRange"
              defaultValue={filters.priceRange}
              className="w-full lg:w-44"
            >
              {priceRangeOptions.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="bg-[#092328] text-white hover:bg-[#12544f]">
              <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
              Terapkan
            </Button>
            <Button asChild variant="outline" className="border-[#8bbb92]">
              <Link href="/produk">
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                Reset
              </Link>
            </Button>
          </div>
        </div>

        <p className="mt-4 text-xs leading-5 text-[#1a4241]">
          Ketik atau pilih saran untuk menambahkan syntax filter, contoh:
          <span className="ml-1 font-medium text-[#092328]">
            tag produk:souvenir; warna:merah; bahan:kulit;
          </span>
        </p>
      </form>

      {filters.textQuery || activeFilters.length > 0 || filters.priceRange !== "all" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[#1a4241]">Filter aktif:</span>

          {filters.textQuery ? (
            <Badge asChild variant="outline" className="border-[#8bbb92]">
              <Link
                href={removeCatalogTextQuery(filters, groups)}
                aria-label={`Hapus pencarian ${filters.textQuery}`}
              >
                Cari: {filters.textQuery}
                <X aria-hidden="true" />
              </Link>
            </Badge>
          ) : null}

          {filters.priceRange !== "all" ? (
            <Badge asChild variant="outline" className="border-[#8bbb92]">
              <Link
                href={buildCatalogHref(filters, { priceRange: "all", page: 1 })}
                aria-label="Hapus filter harga"
              >
                Harga: {priceRangeOptions.find((o) => o.value === filters.priceRange)?.label}
                <X aria-hidden="true" />
              </Link>
            </Badge>
          ) : null}

          {activeFilters.map(({ group, option }) => (
            <Badge
              key={`${group.key}:${option.slug}`}
              asChild
              variant="secondary"
              className="bg-[#d8d2c6] text-[#092328]"
            >
              <Link
                href={removeCatalogFilterToken(filters, groups, group.key, option.slug)}
                aria-label={`Hapus filter ${group.label}: ${option.label}`}
              >
                {group.label}: {option.label}
                <X aria-hidden="true" />
              </Link>
            </Badge>
          ))}

          <Link
            href="/produk"
            className="text-sm text-[#1a4241] underline-offset-4 hover:text-[#092328] hover:underline"
          >
            Hapus semua
          </Link>
        </div>
      ) : null}
    </div>
  );
}
"use client";

import { RiSearchLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

export function ListFilters<T extends string>({ label, search, onSearchChange, options, selected, onSelect }: {
  label: string;
  search: string;
  onSearchChange: (value: string) => void;
  options: readonly { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Input aria-label={`Search ${label}`} placeholder={`Search ${label}…`} type="search" leadingIcon={RiSearchLine} value={search} onChange={onSearchChange} className="min-w-0 flex-1 basis-48" />
      <div className="flex flex-wrap gap-1" role="group" aria-label={`${label} status filter`}>
        {options.map((option) => (
          <Button key={option.value} size="small" variant={selected === option.value ? "primary" : "secondary"} aria-pressed={selected === option.value} onClick={() => onSelect(option.value)}>
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

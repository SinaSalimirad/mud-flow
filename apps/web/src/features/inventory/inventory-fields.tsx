import { Input } from "@/components/ui/input";
import type { WellboreGeometryProgramSectionSelect } from "validation";

export function InventoryField({ label, value, onChange, numeric = false, date = false, disabled = false }: {
  label: string; value: string; onChange: (value: string) => void; numeric?: boolean; date?: boolean; disabled?: boolean;
}) {
  return <label className="block min-w-0 space-y-1.5 text-sm">
    <span className="font-medium">{label}</span>
    <Input type={date ? "date" : "text"} inputMode={numeric ? "decimal" : "text"} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
  </label>;
}
export function parseNumber(value: string) {
  const text = value.trim();
  if (!text) return null;
  return /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
}
export function packageLabel(product: { package_quantity: number | null; package_unit: string | null; width: number | null; height: number | null }) {
  if (product.width !== null && product.height !== null) return `${product.width} × ${product.height} ${product.package_unit === "m x m" ? "m" : "cm"}`;
  return product.package_quantity === null ? "Not specified" : `${product.package_quantity} ${product.package_unit}`;
}
export function sectionLabel(section: WellboreGeometryProgramSectionSelect) {
  return `${section.planned_hole_diameter_inch} in · TD ${section.planned_section_td_m} m`;
}

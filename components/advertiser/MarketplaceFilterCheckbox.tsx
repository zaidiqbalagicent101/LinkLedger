"use client";

type MarketplaceFilterCheckboxProps = {
  name: string;
  value: string;
  label: string;
  checked: boolean;
};

export function MarketplaceFilterCheckbox({
  name,
  value,
  label,
  checked,
}: MarketplaceFilterCheckboxProps) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1.5 text-[13px] leading-5 text-[#52665b] hover:text-[#0e7a5a]">
      <input
        className="mt-0.5 size-4 shrink-0 rounded border-[#cbd8ce] accent-[#0e7a5a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]"
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      />
      <span className="leading-5">{label}</span>
    </label>
  );
}
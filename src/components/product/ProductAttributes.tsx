'use client';

interface AttributeRow {
  key: string;
  label: string;
  value: string;
}

interface ProductAttributesProps {
  attributes: AttributeRow[];
  title: string;
}

export default function ProductAttributes({ attributes, title }: ProductAttributesProps) {
  const filled = attributes.filter((a) => a.value?.trim());
  if (filled.length === 0) return null;

  return (
    <section className="pt-[21px] border-t border-primary-200">
      <h2 className="font-display text-[21px] mb-[13px]">{title}</h2>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-[34px] gap-y-[13px]">
        {filled.map((row) => (
          <div key={row.key} className="flex flex-col gap-[8px]">
            <dt className="text-sm uppercase tracking-wider text-primary-500">{row.label}</dt>
            <dd className="text-primary-900">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
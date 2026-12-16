import { formatPKR } from "@/lib/format";

export default function Price({
  price,
  salePrice,
  className = "",
}: {
  price: number;
  salePrice?: number;
  className?: string;
}) {
  if (salePrice !== undefined && salePrice < price) {
    return (
      <span className={`flex gap-2 ${className}`}>
        <span className="text-sale">{formatPKR(salePrice)}</span>
        <span className="text-black/40 line-through">{formatPKR(price)}</span>
      </span>
    );
  }
  return <span className={className}>{formatPKR(price)}</span>;
}

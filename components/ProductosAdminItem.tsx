import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { Product } from "@/components/admin/catalog/types";

export default function ProductosAdminItem({
  product,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onEdit,
}: {
  product: Product;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: (product: Product) => void;
  onMoveDown: (product: Product) => void;
  onEdit: (product: Product) => void;
}) {
  return (
    <TableRow>
      <TableCell>
        <Link href={`/productos/${product.id}`} className="flex items-center gap-3 text-blue-600 hover:underline" target="_blank">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-gray-100">
            <img
              src={product.fotos[0] || "/placeholder.svg"}
              alt={product.nombre}
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          <span>{product.nombre}</span>
        </Link>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Badge variant="outline">#{product.orden_categoria}</Badge>
          <div className="flex items-center">
            <Button variant="ghost" size="icon" disabled={!canMoveUp} onClick={() => onMoveUp(product)}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" disabled={!canMoveDown} onClick={() => onMoveDown(product)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </TableCell>
      <TableCell>{product.categoria_nombre}</TableCell>
      <TableCell>{product.variaciones.length}</TableCell>
      <TableCell>
        <Badge className={product.activo ? "bg-green-500" : "bg-red-500"}>
          {product.activo ? "Visible" : "Oculto"}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge className={product.en_venta ? "bg-green-500" : "bg-red-500"}>
          {product.en_venta ? "En venta" : "No en venta"}
        </Badge>
      </TableCell>
      <TableCell>{product.temporada || "-"}</TableCell>
      <TableCell className="text-right">
        <Button variant="outline" size="sm" onClick={() => onEdit(product)}>
          Editar
        </Button>
      </TableCell>
    </TableRow>
  );
}
